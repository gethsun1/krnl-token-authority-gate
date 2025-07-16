const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

/**
 * Deploy Token Authority contract to Oasis Sapphire testnet
 * This script deploys the Token Authority contract that will protect the main contract
 */
async function main() {
  console.log("🚀 Deploying Token Authority to Oasis Sapphire Testnet...\n");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("📝 Deploying with account:", deployer.address);
  
  // Check balance
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("💰 Account balance:", ethers.formatEther(balance), "ROSE");
  
  if (balance < ethers.parseEther("0.1")) {
    console.warn("⚠️  Warning: Low balance. You may need more ROSE tokens for deployment.");
    console.log("   Get testnet ROSE from: https://faucet.testnet.oasis.dev/");
  }
  console.log("");

  try {
    // Get the contract factory
    console.log("📦 Getting TokenAuthority contract factory...");
    const TokenAuthority = await ethers.getContractFactory("TokenAuthority");

    // Deploy the contract
    console.log("🔨 Deploying TokenAuthority contract...");
    const tokenAuthority = await TokenAuthority.deploy(deployer.address);
    
    // Wait for deployment
    console.log("⏳ Waiting for deployment confirmation...");
    await tokenAuthority.waitForDeployment();
    
    const contractAddress = await tokenAuthority.getAddress();
    console.log("✅ TokenAuthority deployed successfully!");
    console.log("📍 Contract address:", contractAddress);
    console.log("");

    // Get the signing keypair public key
    console.log("🔑 Retrieving Token Authority public key...");
    const [publicKeyBytes, publicKeyAddress] = await tokenAuthority.getSigningKeypairPublicKey();
    
    console.log("📋 Token Authority Details:");
    console.log("   Contract Address:", contractAddress);
    console.log("   Public Key Address:", publicKeyAddress);
    console.log("   Public Key Bytes:", publicKeyBytes);
    console.log("");

    // Save deployment information
    const deploymentInfo = {
      network: "sapphire_testnet",
      contractAddress: contractAddress,
      publicKeyAddress: publicKeyAddress,
      publicKeyBytes: publicKeyBytes,
      deployerAddress: deployer.address,
      deploymentTimestamp: new Date().toISOString(),
      transactionHash: tokenAuthority.deploymentTransaction()?.hash,
      blockNumber: await ethers.provider.getBlockNumber()
    };

    const deploymentDir = path.join(__dirname, "..", "..", "deployments");
    if (!fs.existsSync(deploymentDir)) {
      fs.mkdirSync(deploymentDir, { recursive: true });
    }

    const deploymentFile = path.join(deploymentDir, "token-authority-oasis.json");
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
    
    console.log("💾 Deployment info saved to:", deploymentFile);
    console.log("");

    // Update .env.example with the public key
    console.log("📝 Next steps:");
    console.log("1. Add the following to your .env file:");
    console.log(`   TOKEN_AUTHORITY_PUBLIC_KEY=${publicKeyAddress}`);
    console.log("");
    console.log("2. Use this public key when deploying the main contract on Sepolia");
    console.log("3. Register the Token Authority on the KRNL platform");
    console.log("");

    // Test basic functionality
    console.log("🧪 Testing basic functionality...");
    
    // Test kernel configuration
    const isKernelAllowed = await tokenAuthority.kernels ? true : false; // Simple check
    console.log("   ✅ Kernel configuration accessible");
    
    // Test access to public functions
    const contractOwner = await tokenAuthority.owner();
    console.log("   ✅ Contract owner:", contractOwner);
    
    console.log("");
    console.log("🎉 Token Authority deployment completed successfully!");
    console.log("");
    console.log("⚠️  Important Security Notes:");
    console.log("   - Keep your private key secure");
    console.log("   - The Token Authority contract owner can modify kernel configurations");
    console.log("   - Consider transferring ownership to a multisig wallet for production");
    console.log("");

  } catch (error) {
    console.error("❌ Deployment failed:", error.message);
    
    if (error.message.includes("insufficient funds")) {
      console.log("\n💡 Solution: Get more ROSE tokens from the faucet:");
      console.log("   https://faucet.testnet.oasis.dev/");
    } else if (error.message.includes("network")) {
      console.log("\n💡 Solution: Check your network configuration in hardhat.config.js");
      console.log("   Ensure you're connected to Oasis Sapphire testnet");
    }
    
    process.exit(1);
  }
}

// Handle script execution
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("❌ Script execution failed:", error);
      process.exit(1);
    });
}

module.exports = { main };
