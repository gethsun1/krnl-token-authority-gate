// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

// Struct to group the parameters
struct KrnlPayload {
    bytes auth;
    bytes kernelResponses;
    bytes kernelParams;
}

struct KernelParameter {
    uint8 resolverType;
    bytes parameters;
    string err;
}

struct KernelResponse {
    uint256 kernelId;
    bytes result;
    string err;
}

/**
 * @title KRNL
 * @dev Base contract for KRNL platform integration
 * This contract provides the core functionality for integrating with the KRNL Operating System (kOS)
 * and validating kernel responses through Token Authority signatures
 */
contract KRNL is Ownable {
    error UnauthorizedTransaction();

    address public tokenAuthorityPublicKey;
    mapping(bytes => bool) public executed;

    event TokenAuthorityUpdated(address indexed oldKey, address indexed newKey);
    event TransactionAuthorized(address indexed sender, bytes32 indexed dataDigest);

    modifier onlyAuthorized(
        KrnlPayload memory krnlPayload,
        bytes memory params
    ) {
        if (!_isAuthorized(krnlPayload, params)) {
            revert UnauthorizedTransaction();
        }

        _;
    }

    constructor(address _tokenAuthorityPublicKey) Ownable(msg.sender) {
        require(_tokenAuthorityPublicKey != address(0), "Invalid Token Authority address");
        tokenAuthorityPublicKey = _tokenAuthorityPublicKey;
        emit TokenAuthorityUpdated(address(0), _tokenAuthorityPublicKey);
    }

    function setTokenAuthorityPublicKey(
        address _tokenAuthorityPublicKey
    ) external onlyOwner {
        require(_tokenAuthorityPublicKey != address(0), "Invalid Token Authority address");
        address oldKey = tokenAuthorityPublicKey;
        tokenAuthorityPublicKey = _tokenAuthorityPublicKey;
        emit TokenAuthorityUpdated(oldKey, _tokenAuthorityPublicKey);
    }

    function _isAuthorized(
        KrnlPayload memory payload,
        bytes memory functionParams
    ) private returns (bool) {
        
        (
            bytes memory kernelResponseSignature,
            bytes32 kernelParamObjectDigest,
            bytes memory signatureToken,
            uint256 nonce,
            bool finalOpinion
        ) = abi.decode(
                payload.auth,
                (bytes, bytes32, bytes, uint256, bool)
            );

        if (finalOpinion == false) {
            revert("Final opinion reverted");
        }

        // Prevent replay attacks
        require(!executed[signatureToken], "Transaction already executed");

        bytes32 kernelResponsesDigest = keccak256(
            abi.encodePacked(payload.kernelResponses, msg.sender)
        );

        address recoveredAddress = ECDSA.recover(
            kernelResponsesDigest,
            kernelResponseSignature
        );

        if (recoveredAddress != tokenAuthorityPublicKey) {
            revert("Invalid signature for kernel responses");
        }

        bytes32 _kernelParamsDigest = keccak256(
            abi.encodePacked(payload.kernelParams, msg.sender)
        );

        bytes32 functionParamsDigest = keccak256(functionParams);

        if (_kernelParamsDigest != kernelParamObjectDigest) {
            revert("Invalid kernel params digest");
        }

        bytes32 dataDigest = keccak256(
            abi.encodePacked(
                functionParamsDigest,
                kernelParamObjectDigest,
                msg.sender,
                nonce,
                finalOpinion
            )
        );

        recoveredAddress = ECDSA.recover(dataDigest, signatureToken);
        if (recoveredAddress != tokenAuthorityPublicKey) {
            revert("Invalid signature for function call");
        }

        // Mark as executed to prevent replay
        executed[signatureToken] = true;
        
        emit TransactionAuthorized(msg.sender, dataDigest);
        return true;
    }

    /**
     * @dev Get the current Token Authority public key
     * @return The address of the Token Authority public key
     */
    function getTokenAuthorityPublicKey() external view returns (address) {
        return tokenAuthorityPublicKey;
    }

    /**
     * @dev Check if a signature has been executed (replay protection)
     * @param signatureToken The signature token to check
     * @return Whether the signature has been executed
     */
    function isExecuted(bytes memory signatureToken) external view returns (bool) {
        return executed[signatureToken];
    }
}
