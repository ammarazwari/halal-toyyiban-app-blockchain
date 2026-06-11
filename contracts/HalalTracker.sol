// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract HalalTracker {
    struct Certificate {
        string productName;
        string ownerName;
        string expiryDate;
        string status;
        bool exists;
    }

    address public admin; 
    mapping(string => Certificate) private certificates;
    
    // 🔴 NEW: An array to keep track of all registered product names
    string[] public productNames;

    modifier onlyAdmin() {
        require(msg.sender == admin, "Access Denied: Only the Halal Authority can do this!");
        _;
    }

    constructor() {
        admin = msg.sender; 
    }

    function addCertificate(string memory _productName, string memory _ownerName, string memory _expiryDate) public onlyAdmin {
        require(!certificates[_productName].exists, "This product is already registered!");

        certificates[_productName] = Certificate(_productName, _ownerName, _expiryDate, "Valid", true);
        
        // 🔴 NEW: Add the new product name to our list
        productNames.push(_productName);
    }

    // 🔴 NEW: Admin function to revoke a certificate
    function revokeCertificate(string memory _productName) public onlyAdmin {
        require(certificates[_productName].exists, "Certificate does not exist!");
        certificates[_productName].status = "Revoked";
    }

    function getCertificate(string memory _productName) public view returns (string memory productName, string memory ownerName, string memory expiryDate, string memory status) {
        require(certificates[_productName].exists, "Certificate not found!");
        Certificate memory cert = certificates[_productName];
        return (cert.productName, cert.ownerName, cert.expiryDate, cert.status);
    }

    // 🔴 NEW: Function to return ALL certificates so we can build the Admin Table
    function getAllCertificates() public view returns (Certificate[] memory) {
        Certificate[] memory allCerts = new Certificate[](productNames.length);
        for (uint i = 0; i < productNames.length; i++) {
            allCerts[i] = certificates[productNames[i]];
        }
        return allCerts;
    }
}