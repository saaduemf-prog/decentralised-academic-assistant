// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IRoleManagerForDocuments {
    function isProfessor(address account) external view returns (bool);
}

contract DocumentRegistry {
    struct Document {
        uint256 id;
        bytes32 fileHash;
        string fileName;
        string targetGroup;
        uint256 timestamp;
        address uploader;
    }

    IRoleManagerForDocuments public roleManager;

    uint256 public documentCount;

    mapping(uint256 => Document) private documents;
    mapping(bytes32 => uint256) private documentIdByHash;

    event DocumentRegistered(
        uint256 indexed id,
        bytes32 indexed fileHash,
        string fileName,
        string targetGroup,
        uint256 timestamp,
        address indexed uploader
    );

    constructor(address roleManagerAddress) {
        require(roleManagerAddress != address(0), "DocumentRegistry: invalid RoleManager address");

        roleManager = IRoleManagerForDocuments(roleManagerAddress);
    }

    modifier onlyProfessor() {
        require(roleManager.isProfessor(msg.sender), "DocumentRegistry: caller is not professor");
        _;
    }

    function registerDocument(
        bytes32 fileHash,
        string calldata fileName,
        string calldata targetGroup
    ) external onlyProfessor returns (uint256) {
        require(fileHash != bytes32(0), "DocumentRegistry: invalid file hash");
        require(bytes(fileName).length > 0, "DocumentRegistry: file name cannot be empty");
        require(bytes(targetGroup).length > 0, "DocumentRegistry: target group cannot be empty");
        require(documentIdByHash[fileHash] == 0, "DocumentRegistry: document already registered");

        documentCount++;

        documents[documentCount] = Document({
            id: documentCount,
            fileHash: fileHash,
            fileName: fileName,
            targetGroup: targetGroup,
            timestamp: block.timestamp,
            uploader: msg.sender
        });

        documentIdByHash[fileHash] = documentCount;

        emit DocumentRegistered(
            documentCount,
            fileHash,
            fileName,
            targetGroup,
            block.timestamp,
            msg.sender
        );

        return documentCount;
    }

    function verifyDocument(bytes32 submittedHash) external view returns (bool) {
        require(submittedHash != bytes32(0), "DocumentRegistry: invalid file hash");

        return documentIdByHash[submittedHash] != 0;
    }

    function getDocument(uint256 documentId) external view returns (
        uint256 id,
        bytes32 fileHash,
        string memory fileName,
        string memory targetGroup,
        uint256 timestamp,
        address uploader
    ) {
        require(documentId > 0 && documentId <= documentCount, "DocumentRegistry: document not found");

        Document memory document = documents[documentId];

        return (
            document.id,
            document.fileHash,
            document.fileName,
            document.targetGroup,
            document.timestamp,
            document.uploader
        );
    }

    function getDocumentIdByHash(bytes32 fileHash) external view returns (uint256) {
        require(fileHash != bytes32(0), "DocumentRegistry: invalid file hash");

        return documentIdByHash[fileHash];
    }
}
