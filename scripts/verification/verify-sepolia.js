const { run } = require("hardhat");
const fs = require("fs");
const path = require("path");

/**
 * Verify the main contract on Sepolia testnet using Etherscan
 */
async function main() {
  console.log("🔍 Verifying TokenGatedContract on Sepolia Testnet...\n");

  // Read deployment information
  const deploymentFile = path.join(__dirname, "..", "..", "deployments", "main-contract-sepolia.json");
  
  if (!fs.existsSync(deploymentFile)) {
    console.error("❌ Deployment file not found:", deploymentFile);
    console.log("💡 Please deploy the contract first using: npm run deploy:main-contract");
    process.exit(1);
  }

  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentFile, "utf8"));
  
  console.log("📋 Contract Information:");
  console.log("   Address:", deploymentInfo.contractAddress);
  console.log("   Network:", deploymentInfo.network);
  console.log("   Token Authority:", deploymentInfo.tokenAuthorityPublicKey);
  console.log("");

  try {
    console.log("🔄 Starting verification process...");
    
    await run("verify:verify", {
      address: deploymentInfo.contractAddress,
      constructorArguments: [deploymentInfo.tokenAuthorityPublicKey],
      network: "sepolia"
    });

    console.log("✅ Contract verification completed successfully!");
    console.log("");
    console.log("🔗 View on Etherscan:");
    console.log(`   https://sepolia.etherscan.io/address/${deploymentInfo.contractAddress}#code`);
    console.log("");

    // Update deployment info with verification status
    deploymentInfo.verified = true;
    deploymentInfo.verificationTimestamp = new Date().toISOString();
    deploymentInfo.etherscanUrl = `https://sepolia.etherscan.io/address/${deploymentInfo.contractAddress}`;
    
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
    console.log("💾 Updated deployment info with verification status");

  } catch (error) {
    console.error("❌ Verification failed:", error.message);
    
    if (error.message.includes("Already Verified")) {
      console.log("✅ Contract is already verified!");
      console.log(`🔗 View on Etherscan: https://sepolia.etherscan.io/address/${deploymentInfo.contractAddress}#code`);
    } else if (error.message.includes("API Key")) {
      console.log("\n💡 Solution: Set your Etherscan API key in .env file:");
      console.log("   ETHERSCAN_API_KEY=your_api_key_here");
      console.log("   Get API key from: https://etherscan.io/apis");
    } else if (error.message.includes("constructor arguments")) {
      console.log("\n💡 Solution: Check constructor arguments:");
      console.log("   Expected: [tokenAuthorityPublicKey]");
      console.log("   Provided:", deploymentInfo.tokenAuthorityPublicKey);
    } else {
      console.log("\n💡 Possible solutions:");
      console.log("   1. Wait a few minutes and try again (contract may not be indexed yet)");
      console.log("   2. Check your network configuration");
      console.log("   3. Verify the contract address is correct");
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
