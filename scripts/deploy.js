const hre = require("hardhat");

async function main() {
  console.log("Deploying HalalTracker contract...");
  
  // Tell Hardhat to look for our compiled HalalTracker code
  const HalalTracker = await hre.ethers.getContractFactory("HalalTracker");
  
  // Deploy it to the network
  const contract = await HalalTracker.deploy();
  await contract.waitForDeployment();
  
  // Print out the official address where it lives
  console.log("🚀 HalalTracker deployed to:", await contract.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});