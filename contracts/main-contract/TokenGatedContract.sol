// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {KRNL, KrnlPayload, KernelParameter, KernelResponse} from "./KRNL.sol";

/**
 * @title TokenGatedContract
 * @dev A demonstration smart contract that uses KRNL protection with token-gated access
 * This contract will be deployed on Sepolia testnet and protected by the Token Authority
 * deployed on Oasis testnet, using the token_authority_gate kernel for validation
 */
contract TokenGatedContract is KRNL {
    
    // Contract state
    string private message;
    uint256 private counter;
    mapping(address => uint256) private userScores;
    mapping(address => uint256) private userLastAccess;
    
    // Events
    event MessageUpdated(address indexed user, string newMessage, uint256 tokenBalance);
    event CounterIncremented(address indexed user, uint256 newValue, uint256 tokenBalance);
    event UserScoreUpdated(address indexed user, uint256 score, uint256 timestamp);
    
    /**
     * @dev Constructor that sets the Token Authority public key
     * @param _tokenAuthorityPublicKey The public key address from the Token Authority contract
     */
    constructor(address _tokenAuthorityPublicKey) KRNL(_tokenAuthorityPublicKey) {
        message = "Welcome to KRNL Token-Gated Contract";
        counter = 0;
    }

    /**
     * @dev Protected function that updates the contract message
     * Only users with sufficient token balance (as validated by token_authority_gate kernel) can call this
     * @param krnlPayload The KRNL payload containing auth, kernel responses, and kernel params
     * @param newMessage The new message to set
     */
    function updateMessage(
        KrnlPayload memory krnlPayload,
        string memory newMessage
    )
        external
        onlyAuthorized(krnlPayload, abi.encode(newMessage))
    {
        // Decode response from token_authority_gate kernel
        KernelResponse[] memory kernelResponses = abi.decode(krnlPayload.kernelResponses, (KernelResponse[]));
        uint256 tokenBalance = 0;
        
        for (uint i = 0; i < kernelResponses.length; i++) {
            // Check for token_authority_gate kernel (ID: 1001)
            if (kernelResponses[i].kernelId == 1001) {
                // Decode the kernel response: { "authorized": bool, "actualBalance": string }
                // For simplicity, we'll assume the balance is encoded as uint256
                (, uint256 balance) = abi.decode(kernelResponses[i].result, (bool, uint256));
                tokenBalance = balance;
            }
        }

        // Update contract state
        message = newMessage;
        userScores[msg.sender] = tokenBalance;
        userLastAccess[msg.sender] = block.timestamp;

        // Emit event
        emit MessageUpdated(msg.sender, newMessage, tokenBalance);
        emit UserScoreUpdated(msg.sender, tokenBalance, block.timestamp);
    }

    /**
     * @dev Protected function that increments a counter
     * Only users with sufficient token balance can call this
     * @param krnlPayload The KRNL payload containing auth, kernel responses, and kernel params
     */
    function incrementCounter(
        KrnlPayload memory krnlPayload
    )
        external
        onlyAuthorized(krnlPayload, abi.encode())
    {
        // Decode response from token_authority_gate kernel
        KernelResponse[] memory kernelResponses = abi.decode(krnlPayload.kernelResponses, (KernelResponse[]));
        uint256 tokenBalance = 0;
        
        for (uint i = 0; i < kernelResponses.length; i++) {
            // Check for token_authority_gate kernel (ID: 1001)
            if (kernelResponses[i].kernelId == 1001) {
                // Decode the kernel response
                (, uint256 balance) = abi.decode(kernelResponses[i].result, (bool, uint256));
                tokenBalance = balance;
            }
        }

        // Update contract state
        counter += 1;
        userScores[msg.sender] = tokenBalance;
        userLastAccess[msg.sender] = block.timestamp;

        // Emit event
        emit CounterIncremented(msg.sender, counter, tokenBalance);
        emit UserScoreUpdated(msg.sender, tokenBalance, block.timestamp);
    }

    /**
     * @dev Protected function for premium users with higher token requirements
     * @param krnlPayload The KRNL payload containing auth, kernel responses, and kernel params
     * @param multiplier The multiplier to apply to the counter
     */
    function premiumIncrement(
        KrnlPayload memory krnlPayload,
        uint256 multiplier
    )
        external
        onlyAuthorized(krnlPayload, abi.encode(multiplier))
    {
        require(multiplier > 0 && multiplier <= 10, "Invalid multiplier");
        
        // Decode response from token_authority_gate kernel
        KernelResponse[] memory kernelResponses = abi.decode(krnlPayload.kernelResponses, (KernelResponse[]));
        uint256 tokenBalance = 0;
        
        for (uint i = 0; i < kernelResponses.length; i++) {
            // Check for token_authority_gate kernel (ID: 1001)
            if (kernelResponses[i].kernelId == 1001) {
                // Decode the kernel response
                (, uint256 balance) = abi.decode(kernelResponses[i].result, (bool, uint256));
                tokenBalance = balance;
            }
        }

        // For premium function, require higher token balance
        // This logic would be enforced by the Token Authority's rules
        
        // Update contract state
        counter += multiplier;
        userScores[msg.sender] = tokenBalance;
        userLastAccess[msg.sender] = block.timestamp;

        // Emit event
        emit CounterIncremented(msg.sender, counter, tokenBalance);
        emit UserScoreUpdated(msg.sender, tokenBalance, block.timestamp);
    }

    // View functions (no KRNL protection needed)
    
    /**
     * @dev Get the current message
     * @return The current message string
     */
    function getMessage() external view returns (string memory) {
        return message;
    }

    /**
     * @dev Get the current counter value
     * @return The current counter value
     */
    function getCounter() external view returns (uint256) {
        return counter;
    }

    /**
     * @dev Get user's score (last token balance)
     * @param user The user address to query
     * @return The user's last recorded token balance
     */
    function getUserScore(address user) external view returns (uint256) {
        return userScores[user];
    }

    /**
     * @dev Get user's last access timestamp
     * @param user The user address to query
     * @return The timestamp of user's last access
     */
    function getUserLastAccess(address user) external view returns (uint256) {
        return userLastAccess[user];
    }

    /**
     * @dev Get contract statistics
     * @return message The current message
     * @return counter The current counter value
     * @return totalUsers The number of users who have accessed the contract
     */
    function getContractStats() external view returns (
        string memory,
        uint256,
        uint256
    ) {
        // Note: totalUsers would require additional tracking in a real implementation
        return (message, counter, 0);
    }

    /**
     * @dev Emergency function to reset the contract (only owner)
     * This function is not protected by KRNL as it's for emergency use
     */
    function emergencyReset() external onlyOwner {
        message = "Contract has been reset";
        counter = 0;
        emit MessageUpdated(msg.sender, message, 0);
    }
}
