// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IRoleManagerForAcknowledgments {
    function isStudent(address account) external view returns (bool);
}

contract AcknowledgmentLog {
    struct Acknowledgment {
        uint256 announcementId;
        address student;
        uint256 timestamp;
    }

    IRoleManagerForAcknowledgments public roleManager;

    mapping(uint256 => mapping(address => Acknowledgment)) private acknowledgments;
    mapping(uint256 => mapping(address => bool)) private hasAcknowledgedAnnouncement;

    event Acknowledged(
        uint256 indexed announcementId,
        address indexed student,
        uint256 timestamp
    );

    constructor(address roleManagerAddress) {
        require(roleManagerAddress != address(0), "AcknowledgmentLog: invalid RoleManager address");

        roleManager = IRoleManagerForAcknowledgments(roleManagerAddress);
    }

    modifier onlyStudent() {
        require(roleManager.isStudent(msg.sender), "AcknowledgmentLog: caller is not student");
        _;
    }

    function acknowledge(uint256 announcementId) external onlyStudent {
        require(announcementId > 0, "AcknowledgmentLog: invalid announcement ID");
        require(
            !hasAcknowledgedAnnouncement[announcementId][msg.sender],
            "AcknowledgmentLog: announcement already acknowledged"
        );

        acknowledgments[announcementId][msg.sender] = Acknowledgment({
            announcementId: announcementId,
            student: msg.sender,
            timestamp: block.timestamp
        });

        hasAcknowledgedAnnouncement[announcementId][msg.sender] = true;

        emit Acknowledged(announcementId, msg.sender, block.timestamp);
    }

    function hasAcknowledged(uint256 announcementId, address student) external view returns (bool) {
        require(announcementId > 0, "AcknowledgmentLog: invalid announcement ID");
        require(student != address(0), "AcknowledgmentLog: invalid student address");

        return hasAcknowledgedAnnouncement[announcementId][student];
    }

    function getAcknowledgmentTimestamp(
        uint256 announcementId,
        address student
    ) external view returns (uint256) {
        require(announcementId > 0, "AcknowledgmentLog: invalid announcement ID");
        require(student != address(0), "AcknowledgmentLog: invalid student address");
        require(
            hasAcknowledgedAnnouncement[announcementId][student],
            "AcknowledgmentLog: acknowledgement not found"
        );

        return acknowledgments[announcementId][student].timestamp;
    }
}
