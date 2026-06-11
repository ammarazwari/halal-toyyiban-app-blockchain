// 1. Setup the connection variables
const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; 

// The updated ABI with the array and revoke functions
const CONTRACT_ABI = [
    "function addCertificate(string memory _productName, string memory _ownerName, string memory _expiryDate) public",
    "function getCertificate(string memory _productName) public view returns (string memory productName, string memory ownerName, string memory expiryDate, string memory status)",
    "function revokeCertificate(string memory _productName) public",
    "function getAllCertificates() public view returns (tuple(string productName, string ownerName, string expiryDate, string status, bool exists)[] memory)"
];

let provider, signer, contract;

// 2. HTML Elements - Blockchain
const connectBtn = document.getElementById('connectBtn');
const walletAddressText = document.getElementById('walletAddress');
const addCertBtn = document.getElementById('addCertBtn');
const verifyBtn = document.getElementById('verifyBtn');
const adminStatus = document.getElementById('adminStatus');

// HTML Elements - Navigation/Pages
const mainPage = document.getElementById('mainPage');
const loginPage = document.getElementById('loginPage');
const adminPage = document.getElementById('adminPage');

// HTML Elements - Login Buttons
const showLoginBtn = document.getElementById('showLoginBtn');
const loginSubmitBtn = document.getElementById('loginSubmitBtn');
const cancelLoginBtn = document.getElementById('cancelLoginBtn');
const logoutBtn = document.getElementById('logoutBtn');


// ==========================================
// NAVIGATION & LOGIN LOGIC
// ==========================================

showLoginBtn.addEventListener('click', () => {
    mainPage.style.display = 'none';
    loginPage.style.display = 'block';
});

cancelLoginBtn.addEventListener('click', () => {
    loginPage.style.display = 'none';
    mainPage.style.display = 'block';
});

loginSubmitBtn.addEventListener('click', () => {
    const user = document.getElementById('username').value;
    const pass = document.getElementById('password').value;

    if (user === 'admin' && pass === 'admin') {
        loginPage.style.display = 'none';
        adminPage.style.display = 'block';
        
        loadTableData(); // 🔴 Load the table when admin logs in
        
        document.getElementById('username').value = '';
        document.getElementById('password').value = '';
    } else {
        alert("Incorrect Username or Password!");
    }
});

logoutBtn.addEventListener('click', () => {
    adminPage.style.display = 'none';
    mainPage.style.display = 'block';
    adminStatus.innerText = ''; 
});


// ==========================================
// BLOCKCHAIN LOGIC
// ==========================================

connectBtn.addEventListener('click', async () => {
    if (window.ethereum) {
        try {
            await window.ethereum.request({ method: 'eth_requestAccounts' });
            provider = new ethers.BrowserProvider(window.ethereum);
            signer = await provider.getSigner();
            contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
            
            const address = await signer.getAddress();
            walletAddressText.innerText = "Connected: " + address;
            connectBtn.innerText = "Wallet Connected";
            connectBtn.style.backgroundColor = "#28a745";
        } catch (error) {
            console.error("User denied account access", error);
        }
    } else {
        alert("Please install MetaMask to use this dApp!");
    }
});

verifyBtn.addEventListener('click', async () => {
    const searchName = document.getElementById('searchName').value;
    if(!searchName) return alert("Please enter a Product Name");

    try {
        if (!contract) {
            provider = new ethers.BrowserProvider(window.ethereum);
            contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
        }

        const result = await contract.getCertificate(searchName);
        
        document.getElementById('resultBox').style.display = "block";
        document.getElementById('resProd').innerText = result[0];
        document.getElementById('resOwn').innerText = result[1];
        document.getElementById('resExp').innerText = result[2];
        document.getElementById('resStatus').innerText = result[3];
        document.getElementById('resStatus').style.color = result[3] === 'Revoked' ? 'red' : 'green';
        
    } catch (error) {
        console.error(error);
        alert("Certificate Not Found! Ensure the name is spelled exactly as registered.");
        document.getElementById('resultBox').style.display = "none";
    }
});

addCertBtn.addEventListener('click', async () => {
    if (!contract || !signer) {
        return alert("You must connect your MetaMask wallet on the main page first!");
    }

    const prodName = document.getElementById('prodName').value;
    const ownName = document.getElementById('ownName').value;
    const expDate = document.getElementById('expDate').value;

    if(!prodName || !ownName || !expDate) return alert("Please fill all fields!");

    try {
        adminStatus.innerText = "Processing transaction on blockchain...";
        adminStatus.style.color = "blue";
        
        const tx = await contract.addCertificate(prodName, ownName, expDate);
        await tx.wait(); 
        
        adminStatus.innerText = "✅ Certificate Added Successfully!";
        adminStatus.style.color = "green";
        
        loadTableData(); // 🔴 Refresh the table immediately after adding
        
        document.getElementById('prodName').value = '';
        document.getElementById('ownName').value = '';
        document.getElementById('expDate').value = '';
    } catch (error) {
        console.error(error);
        adminStatus.innerText = "❌ Transaction Failed. Ensure you are using the Admin Wallet (Account #0)!";
        adminStatus.style.color = "red";
    }
});


// ==========================================
// ADMIN TABLE & REVOKE LOGIC
// ==========================================

async function loadTableData() {
    if(!contract) return;
    try {
        const certs = await contract.getAllCertificates();
        let tableHTML = '';
        
        for(let i = 0; i < certs.length; i++) {
            let cert = certs[i];
            let isRevoked = cert[3] === 'Revoked';
            
            // Create a Revoke button if Valid, otherwise show gray text
            let actionBtn = isRevoked ? 
                '<span style="color: gray; font-weight: bold;">Revoked</span>' : 
                `<button onclick="window.revokeCert('${cert[0]}')" style="background-color: #dc3545; padding: 6px; font-size: 12px; margin: 0; width: 80px;">Revoke</button>`;
                
            tableHTML += `
                <tr style="border-bottom: 1px solid #ddd;">
                    <td style="padding: 12px;">${cert[0]}</td>
                    <td style="padding: 12px;">${cert[1]}</td>
                    <td style="padding: 12px;">${cert[2]}</td>
                    <td style="padding: 12px; color: ${isRevoked ? 'red' : 'green'}; font-weight: bold;">${cert[3]}</td>
                    <td style="padding: 12px;">${actionBtn}</td>
                </tr>
            `;
        }
        document.getElementById('certTableBody').innerHTML = tableHTML;
    } catch (error) {
        console.error("Error loading table data:", error);
    }
}

window.revokeCert = async function(productName) {
    if(!confirm(`Are you sure you want to completely REVOKE the Halal status for ${productName}?`)) return;
    
    try {
        const tx = await contract.revokeCertificate(productName);
        await tx.wait(); // Wait for blockchain confirmation
        alert(`Successfully revoked ${productName}!`);
        loadTableData(); // Refresh the table automatically
    } catch (error) {
        console.error(error);
        alert("Failed to revoke. Make sure you are connected to the Admin Wallet in MetaMask.");
    }
}