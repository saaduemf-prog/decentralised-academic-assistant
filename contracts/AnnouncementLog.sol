// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IRoleManagerForAnnouncements {
    function isProfessor(address account) external view returns (bool);
}

contract AnnouncementLog {
    struct Announcement {
        uint256 id;
        bytes32 contentHash;
        string category;
        string targetGroup;
        uint256 timestamp;
        address publisher;
    }

    IRoleManagerForAnnouncements public roleManager;

    uint256 public announcementCount;

    mapping(uint256 => Announcement) private announcements;

    event AnnouncementPublished(
        uint256 indexed id,
        bytes32 indexed contentHash,
        string category,
        string targetGroup,
        uint256 timestamp,
        address indexed publisher
    );

    constructor(address roleManagerAddress) {
        require(roleManagerAddress != address(0), "AnnouncementLog: invalid RoleManager address");

        roleManager = IRoleManagerForAnnouncements(roleManagerAddress);
    }

    modifier onlyProfessor() {
        require(roleManager.isProfessor(msg.sender), "AnnouncementLog: caller is not professor");
        _;
    }

    function publishAnnouncement(
        bytes32 contentHash,
        string calldata category,
        string calldata targetGroup
    ) external onlyProfessor returns (uint256) {
        require(contentHash != bytes32(0), "AnnouncementLog: invalid content hash");
        require(bytes(category).length > 0, "AnnouncementLog: category cannot be empty");
        require(bytes(targetGroup).length > 0, "AnnouncementLog: target group cannot be empty");

        announcementCount++;

        announcements[announcementCount] = Announcement({
            id: announcementCount,
            contentHash: contentHash,
            category: category,
            targetGroup: targetGroup,
            timestamp: block.timestamp,
            publisher: msg.sender
        });

        emit AnnouncementPublished(
            announcementCount,
            contentHash,
            category,
            targetGroup,
            block.timestamp,
            msg.sender
        );

        return announcementCount;
    }

    function verifyAnnouncement(uint256 announcementId, bytes32 submittedHash) external view returns (bool) {
        require(announcementId > 0 && announcementId <= announcementCount, "AnnouncementLog: announcement not found");

        return announcements[announcementId].contentHash == submittedHash;
    }

    function getAnnouncement(uint256 announcementId) external view returns (
        uint256 id,
        bytes32 contentHash,
        string memory category,
        string memory targetGroup,
        uint256 timestamp,
        address publisher
    ) {
        require(announcementId > 0 && announcementId <= announcementCount, "AnnouncementLog: announcement not found");

        Announcement memory announcement = announcements[announcementId];

        return (
            announcement.id,
            announcement.contentHash,
            announcement.category,
            announcement.targetGroup,
            announcement.timestamp,
            announcement.publisher
        );
    }
}
