const { exec } = require("child_process");
const { promisify } = require("util");
const fs = require("fs");
const path = require("path");

const execAsync = promisify(exec);

/**
 * Deploy complete KRNL integration
 * This script orchestrates the deployment of both contracts in the correct order
 */
async function main() {
  console.log("🚀 Starting Complete KRNL Platform Integration Deployment\n");
  console.log("This will deploy:");
  console.log("1. Token Authority contract on Oasis Sapphire testnet");
  console.log("2. Main protected contract on Sepolia testnet");
  console.log("");

  try {
    // Step 1: Deploy Token Authority on Oasis
    console.log("=" .repeat(60));
    console.log("STEP 1: Deploying Token Authority on Oasis Sapphire Testnet");
    console.log("=" .repeat(60));
    console.log("");

    console.log("🔄 Switching to Oasis Sapphire testnet...");
    const { stdout: oasisOutput, stderr: oasisError } = await execAsync(
      "npx hardhat run scripts/deployment/deploy-token-authority.js --network sapphire_testnet"
    );
    
    if (oasisError) {
      console.error("❌ Oasis deployment error:", oasisError);
    }
    console.log(oasisOutput);

    // Check if Token Authority deployment was successful
    const tokenAuthorityDeploymentFile = path.join(__dirname, "..", "..", "deployments", "token-authority-oasis.json");
    if (!fs.existsSync(tokenAuthorityDeploymentFile)) {
      throw new Error("Token Authority deployment file not found. Deployment may have failed.");
    }

    const tokenAuthorityInfo = JSON.parse(fs.readFileSync(tokenAuthorityDeploymentFile, "utf8"));
    console.log("✅ Token Authority deployment verified");
    console.log("📍 Contract address:", tokenAuthorityInfo.contractAddress);
    console.log("🔑 Public key:", tokenAuthorityInfo.publicKeyAddress);
    console.log("");

    // Wait a moment before next deployment
    console.log("⏳ Waiting 5 seconds before next deployment...");
    await new Promise(resolve => setTimeout(resolve, 5000));

    // Step 2: Deploy Main Contract on Sepolia
    console.log("=" .repeat(60));
    console.log("STEP 2: Deploying Main Contract on Sepolia Testnet");
    console.log("=" .repeat(60));
    console.log("");

    // Set the Token Authority public key in environment for the next deployment
    process.env.TOKEN_AUTHORITY_PUBLIC_KEY = tokenAuthorityInfo.publicKeyAddress;

    console.log("🔄 Switching to Sepolia testnet...");
    const { stdout: sepoliaOutput, stderr: sepoliaError } = await execAsync(
      `TOKEN_AUTHORITY_PUBLIC_KEY=${tokenAuthorityInfo.publicKeyAddress} npx hardhat run scripts/deployment/deploy-main-contract.js --network sepolia`
    );
    
    if (sepoliaError) {
      console.error("❌ Sepolia deployment error:", sepoliaError);
    }
    console.log(sepoliaOutput);

    // Check if Main Contract deployment was successful
    const mainContractDeploymentFile = path.join(__dirname, "..", "..", "deployments", "main-contract-sepolia.json");
    if (!fs.existsSync(mainContractDeploymentFile)) {
      throw new Error("Main contract deployment file not found. Deployment may have failed.");
    }

    const mainContractInfo = JSON.parse(fs.readFileSync(mainContractDeploymentFile, "utf8"));
    console.log("✅ Main contract deployment verified");
    console.log("📍 Contract address:", mainContractInfo.contractAddress);
    console.log("");

    // Step 3: Generate summary
    console.log("=" .repeat(60));
    console.log("DEPLOYMENT SUMMARY");
    console.log("=" .repeat(60));
    console.log("");

    const summary = {
      deploymentTimestamp: new Date().toISOString(),
      tokenAuthority: {
        network: "Oasis Sapphire Testnet",
        contractAddress: tokenAuthorityInfo.contractAddress,
        publicKeyAddress: tokenAuthorityInfo.publicKeyAddress,
        explorerUrl: `https://explorer.sapphire.oasis.dev/address/${tokenAuthorityInfo.contractAddress}`
      },
      mainContract: {
        network: "Sepolia Testnet",
        contractAddress: mainContractInfo.contractAddress,
        tokenAuthorityKey: mainContractInfo.tokenAuthorityPublicKey,
        explorerUrl: `https://sepolia.etherscan.io/address/${mainContractInfo.contractAddress}`
      },
      nextSteps: [
        "Register the token_authority_gate kernel on KRNL platform",
        "Register the Token Authority contract on KRNL platform",
        "Register the main contract on KRNL platform",
        "Test the complete integration using KRNL SDK"
      ]
    };

    const summaryFile = path.join(__dirname, "..", "..", "deployments", "deployment-summary.json");
    fs.writeFileSync(summaryFile, JSON.stringify(summary, null, 2));

    console.log("📋 DEPLOYMENT COMPLETED SUCCESSFULLY!");
    console.log("");
    console.log("🔗 Token Authority (Oasis Sapphire Testnet):");
    console.log("   Address:", summary.tokenAuthority.contractAddress);
    console.log("   Explorer:", summary.tokenAuthority.explorerUrl);
    console.log("");
    console.log("🔗 Main Contract (Sepolia Testnet):");
    console.log("   Address:", summary.mainContract.contractAddress);
    console.log("   Explorer:", summary.mainContract.explorerUrl);
    console.log("");
    console.log("📝 Next Steps:");
    summary.nextSteps.forEach((step, index) => {
      console.log(`   ${index + 1}. ${step}`);
    });
    console.log("");
    console.log("💾 Complete deployment summary saved to:", summaryFile);
    console.log("");
    console.log("🎉 KRNL Platform Integration Setup Complete!");

  } catch (error) {
    console.error("❌ Deployment process failed:", error.message);
    console.log("");
    console.log("💡 Troubleshooting:");
    console.log("1. Check your .env file has all required variables");
    console.log("2. Ensure you have sufficient funds on both networks");
    console.log("3. Verify network connectivity");
    console.log("4. Check individual deployment scripts for specific errors");
    console.log("");
    console.log("🔧 Manual deployment:");
    console.log("   npm run deploy:token-authority");
    console.log("   npm run deploy:main-contract");
    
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
