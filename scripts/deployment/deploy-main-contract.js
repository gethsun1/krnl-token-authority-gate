const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

/**
 * Deploy TokenGatedContract to Sepolia testnet
 * This script deploys the main contract that will be protected by KRNL
 */
async function main() {
  console.log("🚀 Deploying TokenGatedContract to Sepolia Testnet...\n");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("📝 Deploying with account:", deployer.address);
  
  // Check balance
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("💰 Account balance:", ethers.formatEther(balance), "ETH");
  
  if (balance < ethers.parseEther("0.01")) {
    console.warn("⚠️  Warning: Low balance. You may need more ETH for deployment.");
    console.log("   Get testnet ETH from: https://sepoliafaucet.com/");
  }
  console.log("");

  // Get Token Authority public key from environment or deployment file
  let tokenAuthorityPublicKey = process.env.TOKEN_AUTHORITY_PUBLIC_KEY;
  
  if (!tokenAuthorityPublicKey) {
    // Try to read from deployment file
    const deploymentFile = path.join(__dirname, "..", "..", "deployments", "token-authority-oasis.json");
    if (fs.existsSync(deploymentFile)) {
      const deploymentInfo = JSON.parse(fs.readFileSync(deploymentFile, "utf8"));
      tokenAuthorityPublicKey = deploymentInfo.publicKeyAddress;
      console.log("📖 Read Token Authority public key from deployment file");
    }
  }

  if (!tokenAuthorityPublicKey || !ethers.isAddress(tokenAuthorityPublicKey)) {
    console.error("❌ Error: TOKEN_AUTHORITY_PUBLIC_KEY not found or invalid");
    console.log("\n💡 Solutions:");
    console.log("1. Set TOKEN_AUTHORITY_PUBLIC_KEY in your .env file");
    console.log("2. Deploy Token Authority first using: npm run deploy:token-authority");
    console.log("3. Ensure the address is a valid Ethereum address");
    process.exit(1);
  }

  console.log("🔑 Token Authority Public Key:", tokenAuthorityPublicKey);
  console.log("");

  try {
    // Get the contract factory
    console.log("📦 Getting TokenGatedContract contract factory...");
    const TokenGatedContract = await ethers.getContractFactory("TokenGatedContract");

    // Deploy the contract
    console.log("🔨 Deploying TokenGatedContract...");
    console.log("   Constructor args: [tokenAuthorityPublicKey]");
    
    const tokenGatedContract = await TokenGatedContract.deploy(tokenAuthorityPublicKey);
    
    // Wait for deployment
    console.log("⏳ Waiting for deployment confirmation...");
    await tokenGatedContract.waitForDeployment();
    
    const contractAddress = await tokenGatedContract.getAddress();
    console.log("✅ TokenGatedContract deployed successfully!");
    console.log("📍 Contract address:", contractAddress);
    console.log("");

    // Verify the deployment
    console.log("🔍 Verifying deployment...");
    const deployedTokenAuthority = await tokenGatedContract.getTokenAuthorityPublicKey();
    const contractOwner = await tokenGatedContract.owner();
    const initialMessage = await tokenGatedContract.getMessage();
    const initialCounter = await tokenGatedContract.getCounter();

    console.log("📋 Contract Details:");
    console.log("   Contract Address:", contractAddress);
    console.log("   Token Authority Key:", deployedTokenAuthority);
    console.log("   Contract Owner:", contractOwner);
    console.log("   Initial Message:", initialMessage);
    console.log("   Initial Counter:", initialCounter.toString());
    console.log("");

    // Verify Token Authority key matches
    if (deployedTokenAuthority.toLowerCase() !== tokenAuthorityPublicKey.toLowerCase()) {
      console.warn("⚠️  Warning: Token Authority key mismatch!");
      console.log("   Expected:", tokenAuthorityPublicKey);
      console.log("   Deployed:", deployedTokenAuthority);
    } else {
      console.log("✅ Token Authority key verified");
    }
    console.log("");

    // Save deployment information
    const deploymentInfo = {
      network: "sepolia",
      contractAddress: contractAddress,
      tokenAuthorityPublicKey: deployedTokenAuthority,
      contractOwner: contractOwner,
      deployerAddress: deployer.address,
      deploymentTimestamp: new Date().toISOString(),
      transactionHash: tokenGatedContract.deploymentTransaction()?.hash,
      blockNumber: await ethers.provider.getBlockNumber(),
      initialState: {
        message: initialMessage,
        counter: initialCounter.toString()
      }
    };

    const deploymentDir = path.join(__dirname, "..", "..", "deployments");
    if (!fs.existsSync(deploymentDir)) {
      fs.mkdirSync(deploymentDir, { recursive: true });
    }

    const deploymentFile = path.join(deploymentDir, "main-contract-sepolia.json");
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
    
    console.log("💾 Deployment info saved to:", deploymentFile);
    console.log("");

    console.log("📝 Next steps:");
    console.log("1. Verify the contract on Etherscan:");
    console.log(`   npx hardhat verify --network sepolia ${contractAddress} "${tokenAuthorityPublicKey}"`);
    console.log("");
    console.log("2. Register the smart contract on KRNL platform:");
    console.log("   - Contract address:", contractAddress);
    console.log("   - Network: Sepolia testnet");
    console.log("   - Token Authority:", tokenAuthorityPublicKey);
    console.log("");
    console.log("3. Test the integration:");
    console.log("   - Use KRNL SDK to interact with protected functions");
    console.log("   - Ensure token_authority_gate kernel is properly configured");
    console.log("");

    console.log("🎉 Main contract deployment completed successfully!");
    console.log("");
    console.log("⚠️  Important Notes:");
    console.log("   - All protected functions require KRNL authorization");
    console.log("   - Users need sufficient token balance to access protected functions");
    console.log("   - The Token Authority validates all kernel responses");
    console.log("");

  } catch (error) {
    console.error("❌ Deployment failed:", error.message);
    
    if (error.message.includes("insufficient funds")) {
      console.log("\n💡 Solution: Get more ETH from the Sepolia faucet:");
      console.log("   https://sepoliafaucet.com/");
    } else if (error.message.includes("network")) {
      console.log("\n💡 Solution: Check your network configuration in hardhat.config.js");
      console.log("   Ensure you're connected to Sepolia testnet");
    } else if (error.message.includes("constructor")) {
      console.log("\n💡 Solution: Check the Token Authority public key:");
      console.log("   Ensure TOKEN_AUTHORITY_PUBLIC_KEY is set correctly");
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
