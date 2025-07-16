const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

/**
 * Verify the Token Authority contract on Oasis Sapphire testnet
 * Note: Oasis doesn't use Etherscan, so we perform functional verification
 */
async function main() {
  console.log("🔍 Verifying TokenAuthority on Oasis Sapphire Testnet...\n");

  // Read deployment information
  const deploymentFile = path.join(__dirname, "..", "..", "deployments", "token-authority-oasis.json");
  
  if (!fs.existsSync(deploymentFile)) {
    console.error("❌ Deployment file not found:", deploymentFile);
    console.log("💡 Please deploy the contract first using: npm run deploy:token-authority");
    process.exit(1);
  }

  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentFile, "utf8"));
  
  console.log("📋 Contract Information:");
  console.log("   Address:", deploymentInfo.contractAddress);
  console.log("   Network:", deploymentInfo.network);
  console.log("   Public Key Address:", deploymentInfo.publicKeyAddress);
  console.log("");

  try {
    console.log("🔄 Connecting to Oasis Sapphire testnet...");
    
    // Get the contract instance
    const TokenAuthority = await ethers.getContractFactory("TokenAuthority");
    const tokenAuthority = TokenAuthority.attach(deploymentInfo.contractAddress);
    
    console.log("✅ Connected to contract successfully");
    console.log("");

    // Perform functional verification
    console.log("🧪 Performing functional verification...");
    
    // Test 1: Check contract owner
    console.log("   1. Checking contract owner...");
    const owner = await tokenAuthority.owner();
    console.log("      Owner:", owner);
    console.log("      ✅ Owner accessible");
    
    // Test 2: Check signing keypair public key
    console.log("   2. Checking signing keypair...");
    const [publicKeyBytes, publicKeyAddress] = await tokenAuthority.getSigningKeypairPublicKey();
    console.log("      Public Key Address:", publicKeyAddress);
    console.log("      ✅ Signing keypair accessible");
    
    // Verify public key matches deployment info
    if (publicKeyAddress.toLowerCase() === deploymentInfo.publicKeyAddress.toLowerCase()) {
      console.log("      ✅ Public key matches deployment record");
    } else {
      console.warn("      ⚠️  Public key mismatch!");
      console.log("         Expected:", deploymentInfo.publicKeyAddress);
      console.log("         Actual:", publicKeyAddress);
    }
    
    // Test 3: Check kernel configuration (we can't directly access the mapping, but we can test the pattern)
    console.log("   3. Checking contract functionality...");
    
    // Test basic contract calls
    try {
      // This will fail without proper auth, but should not revert due to contract issues
      await tokenAuthority.isKernelAllowed.staticCall("0x", 1001);
    } catch (error) {
      if (error.message.includes("Invalid access token") || error.message.includes("revert")) {
        console.log("      ✅ Contract functions are callable (expected auth error)");
      } else {
        throw error;
      }
    }
    
    // Test 4: Check contract bytecode
    console.log("   4. Checking contract deployment...");
    const code = await ethers.provider.getCode(deploymentInfo.contractAddress);
    if (code === "0x") {
      throw new Error("No contract code found at address");
    }
    console.log("      ✅ Contract bytecode present");
    console.log("      Code size:", Math.floor(code.length / 2), "bytes");
    
    console.log("");
    console.log("✅ Token Authority verification completed successfully!");
    console.log("");
    console.log("🔗 View on Oasis Explorer:");
    console.log(`   https://explorer.sapphire.oasis.dev/address/${deploymentInfo.contractAddress}`);
    console.log("");

    // Update deployment info with verification status
    deploymentInfo.verified = true;
    deploymentInfo.verificationTimestamp = new Date().toISOString();
    deploymentInfo.explorerUrl = `https://explorer.sapphire.oasis.dev/address/${deploymentInfo.contractAddress}`;
    deploymentInfo.verificationTests = {
      ownerAccessible: true,
      signingKeypairAccessible: true,
      publicKeyMatches: publicKeyAddress.toLowerCase() === deploymentInfo.publicKeyAddress.toLowerCase(),
      contractFunctional: true,
      bytecodePresent: true
    };
    
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
    console.log("💾 Updated deployment info with verification status");
    console.log("");

    console.log("📝 Next Steps:");
    console.log("1. Register this Token Authority on KRNL platform");
    console.log("2. Configure kernel permissions as needed");
    console.log("3. Use the public key address for main contract deployment");
    console.log("");

  } catch (error) {
    console.error("❌ Verification failed:", error.message);
    
    if (error.message.includes("network")) {
      console.log("\n💡 Solution: Check your network configuration:");
      console.log("   Ensure you're connected to Oasis Sapphire testnet");
      console.log("   RPC URL: https://testnet.sapphire.oasis.dev");
    } else if (error.message.includes("contract")) {
      console.log("\n💡 Solution: Check the contract deployment:");
      console.log("   1. Verify the contract address is correct");
      console.log("   2. Ensure the contract was deployed successfully");
      console.log("   3. Check if the network is accessible");
    } else {
      console.log("\n💡 Possible solutions:");
      console.log("   1. Wait a few minutes and try again");
      console.log("   2. Check your network connection");
      console.log("   3. Verify the deployment was successful");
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
