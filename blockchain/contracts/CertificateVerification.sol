// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title CertificateVerification
 * @notice Tamper-proof academic credential registry anchored on Ethereum.
 * @dev Stores only cryptographic fingerprints (SHA-256 PDF hash), IPFS CIDs,
 *      issuer addresses, timestamps, and revocation metadata. No student PII is stored on-chain.
 */
contract CertificateVerification is AccessControl, ReentrancyGuard {
    bytes32 public constant ISSUER_ROLE = keccak256("ISSUER_ROLE");

    struct Certificate {
        bytes32 certificateHash;
        string certificateId;
        string ipfsCID;
        address issuer;
        bool isRevoked;
        uint256 issuedAt;
        uint256 revokedAt;
        string revocationReason;
    }

    // keccak256(bytes(certificateId)) => Certificate
    mapping(bytes32 => Certificate) private _certificates;
    mapping(bytes32 => bool) private _certificateExists;

    // certificateHash => registered flag & idKey for hash-only lookup and duplicate prevention
    mapping(bytes32 => bool) private _hashExists;
    mapping(bytes32 => bytes32) private _hashToIdKey;

    uint256 private _totalCertificates;
    uint256 private _totalRevoked;

    error InvalidCertificateHash();
    error InvalidCertificateId();
    error InvalidIpfsCID();
    error InvalidRevocationReason();
    error InvalidAddress();
    error CertificateAlreadyExists(string certificateId);
    error CertificateHashAlreadyRegistered(bytes32 certificateHash);
    error CertificateNotFound(string certificateId);
    error CertificateAlreadyRevoked(string certificateId);
    error UnauthorizedRevocation(address caller, string certificateId);

    event CertificateIssued(
        bytes32 indexed idKey,
        string certificateId,
        bytes32 indexed certificateHash,
        string ipfsCID,
        address indexed issuer,
        uint256 issuedAt
    );

    event CertificateRevoked(
        bytes32 indexed idKey,
        string certificateId,
        address indexed revokedBy,
        string reason,
        uint256 revokedAt
    );

    event IssuerRoleGranted(address indexed account, address indexed grantedBy);
    event IssuerRoleRevoked(address indexed account, address indexed revokedBy);

    /**
     * @param initialAdmin Institutional super-admin granted DEFAULT_ADMIN_ROLE and ISSUER_ROLE.
     */
    constructor(address initialAdmin) {
        if (initialAdmin == address(0)) revert InvalidAddress();
        _grantRole(DEFAULT_ADMIN_ROLE, initialAdmin);
        _grantRole(ISSUER_ROLE, initialAdmin);
        emit IssuerRoleGranted(initialAdmin, msg.sender);
    }

    /**
     * @notice Authorize an institutional wallet address to issue certificates.
     */
    function grantIssuerRole(address account) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (account == address(0)) revert InvalidAddress();
        _grantRole(ISSUER_ROLE, account);
        emit IssuerRoleGranted(account, msg.sender);
    }

    /**
     * @notice Revoke issuance permission from a wallet address.
     */
    function revokeIssuerRole(address account) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (account == address(0)) revert InvalidAddress();
        _revokeRole(ISSUER_ROLE, account);
        emit IssuerRoleRevoked(account, msg.sender);
    }

    /**
     * @notice Check whether an address currently holds ISSUER_ROLE.
     */
    function isAuthorizedIssuer(address account) external view returns (bool) {
        return hasRole(ISSUER_ROLE, account);
    }

    /**
     * @notice Register a new certificate fingerprint on-chain.
     * @param certificateHash SHA-256 hash (32 bytes) of the final PDF credential.
     * @param certificateId Unique human-readable credential identifier.
     * @param ipfsCID Content identifier returned by IPFS / Pinata.
     */
    function issueCertificate(
        bytes32 certificateHash,
        string calldata certificateId,
        string calldata ipfsCID
    ) external onlyRole(ISSUER_ROLE) nonReentrant {
        if (certificateHash == bytes32(0)) revert InvalidCertificateHash();

        uint256 idLen = bytes(certificateId).length;
        if (idLen == 0 || idLen > 128) revert InvalidCertificateId();

        uint256 cidLen = bytes(ipfsCID).length;
        if (cidLen == 0 || cidLen > 128) revert InvalidIpfsCID();

        bytes32 idKey = keccak256(bytes(certificateId));
        if (_certificateExists[idKey]) revert CertificateAlreadyExists(certificateId);
        if (_hashExists[certificateHash]) revert CertificateHashAlreadyRegistered(certificateHash);

        _certificates[idKey] = Certificate({
            certificateHash: certificateHash,
            certificateId: certificateId,
            ipfsCID: ipfsCID,
            issuer: msg.sender,
            issuedAt: block.timestamp,
            isRevoked: false,
            revokedAt: 0,
            revocationReason: ""
        });

        _certificateExists[idKey] = true;
        _hashExists[certificateHash] = true;
        _hashToIdKey[certificateHash] = idKey;

        unchecked {
            ++_totalCertificates;
        }

        emit CertificateIssued(
            idKey,
            certificateId,
            certificateHash,
            ipfsCID,
            msg.sender,
            block.timestamp
        );
    }

    /**
     * @notice Permanently revoke an issued certificate with an on-chain audit reason.
     * @dev Only DEFAULT_ADMIN_ROLE or the original issuing address (still holding ISSUER_ROLE) can revoke.
     */
    function revokeCertificate(
        string calldata certificateId,
        string calldata reason
    ) external nonReentrant {
        if (bytes(certificateId).length == 0) revert InvalidCertificateId();

        uint256 reasonLen = bytes(reason).length;
        if (reasonLen == 0 || reasonLen > 512) revert InvalidRevocationReason();

        bytes32 idKey = keccak256(bytes(certificateId));
        if (!_certificateExists[idKey]) revert CertificateNotFound(certificateId);

        Certificate storage cert = _certificates[idKey];

        bool isAdmin = hasRole(DEFAULT_ADMIN_ROLE, msg.sender);
        bool isOriginalIssuer = hasRole(ISSUER_ROLE, msg.sender) && cert.issuer == msg.sender;
        if (!isAdmin && !isOriginalIssuer) {
            revert UnauthorizedRevocation(msg.sender, certificateId);
        }

        if (cert.isRevoked) revert CertificateAlreadyRevoked(certificateId);

        cert.isRevoked = true;
        cert.revokedAt = block.timestamp;
        cert.revocationReason = reason;

        unchecked {
            ++_totalRevoked;
        }

        emit CertificateRevoked(idKey, certificateId, msg.sender, reason, block.timestamp);
    }

    /**
     * @notice Verify a certificate by ID and optional document SHA-256 hash.
     * @dev Pass bytes32(0) as documentHash for ID-only existence/revocation inspection.
     */
    function verifyCertificate(
        string calldata certificateId,
        bytes32 documentHash
    )
        external
        view
        returns (
            bool exists,
            bool isAuthentic,
            bool hashMatches,
            bool isRevoked,
            address issuer,
            uint256 issuedAt,
            uint256 revokedAt,
            string memory ipfsCID
        )
    {
        if (bytes(certificateId).length == 0) revert InvalidCertificateId();

        bytes32 idKey = keccak256(bytes(certificateId));
        if (!_certificateExists[idKey]) {
            return (false, false, false, false, address(0), 0, 0, "");
        }

        Certificate storage cert = _certificates[idKey];
        bool matched = documentHash == bytes32(0) ? true : (cert.certificateHash == documentHash);
        bool authentic = matched && !cert.isRevoked;

        return (
            true,
            authentic,
            matched,
            cert.isRevoked,
            cert.issuer,
            cert.issuedAt,
            cert.revokedAt,
            cert.ipfsCID
        );
    }

    /**
     * @notice Verify a credential strictly from its SHA-256 PDF hash.
     */
    function verifyByHash(
        bytes32 documentHash
    )
        external
        view
        returns (
            bool exists,
            bool isAuthentic,
            bool isRevoked,
            string memory certificateId,
            address issuer,
            uint256 issuedAt,
            uint256 revokedAt,
            string memory ipfsCID
        )
    {
        if (documentHash == bytes32(0)) revert InvalidCertificateHash();
        if (!_hashExists[documentHash]) {
            return (false, false, false, "", address(0), 0, 0, "");
        }

        bytes32 idKey = _hashToIdKey[documentHash];
        Certificate storage cert = _certificates[idKey];

        return (
            true,
            !cert.isRevoked,
            cert.isRevoked,
            cert.certificateId,
            cert.issuer,
            cert.issuedAt,
            cert.revokedAt,
            cert.ipfsCID
        );
    }

    /**
     * @notice Retrieve complete on-chain metadata for a registered certificate.
     */
    function getCertificate(
        string calldata certificateId
    )
        external
        view
        returns (
            bytes32 certificateHash,
            string memory id,
            string memory ipfsCID,
            address issuer,
            uint256 issuedAt,
            bool isRevoked,
            uint256 revokedAt,
            string memory revocationReason
        )
    {
        if (bytes(certificateId).length == 0) revert InvalidCertificateId();

        bytes32 idKey = keccak256(bytes(certificateId));
        if (!_certificateExists[idKey]) revert CertificateNotFound(certificateId);

        Certificate storage cert = _certificates[idKey];
        return (
            cert.certificateHash,
            cert.certificateId,
            cert.ipfsCID,
            cert.issuer,
            cert.issuedAt,
            cert.isRevoked,
            cert.revokedAt,
            cert.revocationReason
        );
    }

    function certificateExists(string calldata certificateId) external view returns (bool) {
        if (bytes(certificateId).length == 0) return false;
        return _certificateExists[keccak256(bytes(certificateId))];
    }

    function isCertificateRevoked(string calldata certificateId) external view returns (bool) {
        if (bytes(certificateId).length == 0) revert InvalidCertificateId();
        bytes32 idKey = keccak256(bytes(certificateId));
        if (!_certificateExists[idKey]) revert CertificateNotFound(certificateId);
        return _certificates[idKey].isRevoked;
    }

    function getTotalCertificates() external view returns (uint256) {
        return _totalCertificates;
    }

    function getTotalRevoked() external view returns (uint256) {
        return _totalRevoked;
    }
}
