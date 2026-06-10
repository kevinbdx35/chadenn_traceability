// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";

contract RoleManager is AccessControl {
    bytes32 public constant PRODUCER_ROLE    = keccak256("PRODUCER_ROLE");
    bytes32 public constant PROCESSOR_ROLE   = keccak256("PROCESSOR_ROLE");
    bytes32 public constant LOGISTICIAN_ROLE = keccak256("LOGISTICIAN_ROLE");
    bytes32 public constant DISTRIBUTOR_ROLE = keccak256("DISTRIBUTOR_ROLE");

    constructor(address admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    /// Attribution d'un rôle acteur — seul l'admin peut appeler cette fonction.
    /// Seuls les quatre rôles métier reconnus sont acceptés.
    function grantActorRole(bytes32 role, address account)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        require(
            role == PRODUCER_ROLE    ||
            role == PROCESSOR_ROLE   ||
            role == LOGISTICIAN_ROLE ||
            role == DISTRIBUTOR_ROLE,
            "RoleManager: invalid role"
        );
        _grantRole(role, account);
    }

    /// Révocation d'un rôle acteur — seul l'admin peut appeler cette fonction.
    function revokeActorRole(bytes32 role, address account)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        _revokeRole(role, account);
    }
}
