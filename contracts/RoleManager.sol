// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";

contract RoleManager is AccessControl {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant PROFESSOR_ROLE = keccak256("PROFESSOR_ROLE");
    bytes32 public constant STUDENT_ROLE = keccak256("STUDENT_ROLE");

    mapping(address => string) private userGroups;

    event AdminAssigned(address indexed account);
    event ProfessorAssigned(address indexed account);
    event StudentAssigned(address indexed account);
    event GroupAssigned(address indexed account, string groupName);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);

        _setRoleAdmin(ADMIN_ROLE, ADMIN_ROLE);
        _setRoleAdmin(PROFESSOR_ROLE, ADMIN_ROLE);
        _setRoleAdmin(STUDENT_ROLE, ADMIN_ROLE);
    }

    modifier onlyAdmin() {
        require(hasRole(ADMIN_ROLE, msg.sender), "RoleManager: caller is not admin");
        _;
    }

    function assignAdmin(address account) external onlyAdmin {
        require(account != address(0), "RoleManager: invalid account");

        _grantRole(ADMIN_ROLE, account);

        emit AdminAssigned(account);
    }

    function assignProfessor(address account) external onlyAdmin {
        require(account != address(0), "RoleManager: invalid account");

        _grantRole(PROFESSOR_ROLE, account);

        emit ProfessorAssigned(account);
    }

    function assignStudent(address account) external onlyAdmin {
        require(account != address(0), "RoleManager: invalid account");

        _grantRole(STUDENT_ROLE, account);

        emit StudentAssigned(account);
    }

    function assignGroup(address account, string calldata groupName) external onlyAdmin {
        require(account != address(0), "RoleManager: invalid account");
        require(bytes(groupName).length > 0, "RoleManager: group cannot be empty");

        userGroups[account] = groupName;

        emit GroupAssigned(account, groupName);
    }

    function isAdmin(address account) external view returns (bool) {
        return hasRole(ADMIN_ROLE, account);
    }

    function isProfessor(address account) external view returns (bool) {
        return hasRole(PROFESSOR_ROLE, account);
    }

    function isStudent(address account) external view returns (bool) {
        return hasRole(STUDENT_ROLE, account);
    }

    function getUserGroup(address account) external view returns (string memory) {
        return userGroups[account];
    }
}
