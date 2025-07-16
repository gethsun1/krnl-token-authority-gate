const { exec } = require("child_process");
const { promisify } = require("util");
const fs = require("fs");
const path = require("path");

const execAsync = promisify(exec);

/**
 * Verify all deployed contracts
 * This script verifies both the Token Authority and main contract
 */
async function main() {
  console.log("🔍 Starting Complete Contract Verification Process\n");
  console.log("This will verify:");
  console.log("1. Token Authority contract on Oasis Sapphire testnet");
  console.log("2. Main contract on Sepolia testnet");
  console.log("");

  const results = {
    tokenAuthority: { verified: false, error: null },
    mainContract: { verified: false, error: null }
  };

  try {
    // Step 1: Verify Token Authority on Oasis
    console.log("=" .repeat(60));
    console.log("STEP 1: Verifying Token Authority on Oasis Sapphire Testnet");
    console.log("=" .repeat(60));
    console.log("");

    try {
      const { stdout: oasisOutput, stderr: oasisError } = await execAsync(
        "npx hardhat run scripts/verification/verify-oasis.js --network sapphire_testnet"
      );
      
      if (oasisError && !oasisError.includes("Warning")) {
        throw new Error(oasisError);
      }
      
      console.log(oasisOutput);
      results.tokenAuthority.verified = true;
      console.log("✅ Token Authority verification completed");
      
    } catch (error) {
      console.error("❌ Token Authority verification failed:", error.message);
      results.tokenAuthority.error = error.message;
    }

    console.log("");

    // Step 2: Verify Main Contract on Sepolia
    console.log("=" .repeat(60));
    console.log("STEP 2: Verifying Main Contract on Sepolia Testnet");
    console.log("=" .repeat(60));
    console.log("");

    try {
      const { stdout: sepoliaOutput, stderr: sepoliaError } = await execAsync(
        "npx hardhat run scripts/verification/verify-sepolia.js --network sepolia"
      );
      
      if (sepoliaError && !sepoliaError.includes("Warning")) {
        throw new Error(sepoliaError);
      }
      
      console.log(sepoliaOutput);
      results.mainContract.verified = true;
      console.log("✅ Main contract verification completed");
      
    } catch (error) {
      console.error("❌ Main contract verification failed:", error.message);
      results.mainContract.error = error.message;
    }

    console.log("");

    // Step 3: Generate verification summary
    console.log("=" .repeat(60));
    console.log("VERIFICATION SUMMARY");
    console.log("=" .repeat(60));
    console.log("");

    const summary = {
      verificationTimestamp: new Date().toISOString(),
      results: results,
      overallSuccess: results.tokenAuthority.verified && results.mainContract.verified
    };

    // Read deployment info for URLs
    const tokenAuthorityFile = path.join(__dirname, "..", "..", "deployments", "token-authority-oasis.json");
    const mainContractFile = path.join(__dirname, "..", "..", "deployments", "main-contract-sepolia.json");

    if (fs.existsSync(tokenAuthorityFile)) {
      const tokenAuthorityInfo = JSON.parse(fs.readFileSync(tokenAuthorityFile, "utf8"));
      summary.tokenAuthority = {
        address: tokenAuthorityInfo.contractAddress,
        network: "Oasis Sapphire Testnet",
        verified: results.tokenAuthority.verified,
        explorerUrl: `https://explorer.sapphire.oasis.dev/address/${tokenAuthorityInfo.contractAddress}`,
        error: results.tokenAuthority.error
      };
    }

    if (fs.existsSync(mainContractFile)) {
      const mainContractInfo = JSON.parse(fs.readFileSync(mainContractFile, "utf8"));
      summary.mainContract = {
        address: mainContractInfo.contractAddress,
        network: "Sepolia Testnet",
        verified: results.mainContract.verified,
        explorerUrl: `https://sepolia.etherscan.io/address/${mainContractInfo.contractAddress}`,
        error: results.mainContract.error
      };
    }

    const summaryFile = path.join(__dirname, "..", "..", "deployments", "verification-summary.json");
    fs.writeFileSync(summaryFile, JSON.stringify(summary, null, 2));

    console.log("📋 VERIFICATION RESULTS:");
    console.log("");
    
    if (summary.tokenAuthority) {
      console.log("🔗 Token Authority (Oasis Sapphire Testnet):");
      console.log("   Address:", summary.tokenAuthority.address);
      console.log("   Status:", summary.tokenAuthority.verified ? "✅ Verified" : "❌ Failed");
      console.log("   Explorer:", summary.tokenAuthority.explorerUrl);
      if (summary.tokenAuthority.error) {
        console.log("   Error:", summary.tokenAuthority.error);
      }
      console.log("");
    }

    if (summary.mainContract) {
      console.log("🔗 Main Contract (Sepolia Testnet):");
      console.log("   Address:", summary.mainContract.address);
      console.log("   Status:", summary.mainContract.verified ? "✅ Verified" : "❌ Failed");
      console.log("   Explorer:", summary.mainContract.explorerUrl);
      if (summary.mainContract.error) {
        console.log("   Error:", summary.mainContract.error);
      }
      console.log("");
    }

    console.log("💾 Verification summary saved to:", summaryFile);
    console.log("");

    if (summary.overallSuccess) {
      console.log("🎉 ALL CONTRACTS VERIFIED SUCCESSFULLY!");
      console.log("");
      console.log("📝 Next Steps:");
      console.log("1. Register contracts on KRNL platform");
      console.log("2. Test the complete integration");
      console.log("3. Deploy to production networks when ready");
    } else {
      console.log("⚠️  VERIFICATION PARTIALLY COMPLETED");
      console.log("");
      console.log("📝 Action Required:");
      if (!results.tokenAuthority.verified) {
        console.log("- Fix Token Authority verification issues");
      }
      if (!results.mainContract.verified) {
        console.log("- Fix main contract verification issues");
      }
      console.log("- Re-run verification for failed contracts");
    }

  } catch (error) {
    console.error("❌ Verification process failed:", error.message);
    console.log("");
    console.log("💡 Troubleshooting:");
    console.log("1. Check that contracts are deployed");
    console.log("2. Verify network connectivity");
    console.log("3. Ensure API keys are configured");
    console.log("4. Run individual verification scripts for detailed errors");
    console.log("");
    console.log("🔧 Manual verification:");
    console.log("   npm run verify:oasis");
    console.log("   npm run verify:sepolia");
    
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
