// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/IAccessControl.sol";
import "./interfaces/IBatchRegistry.sol";

/// @dev block.timestamp sur VeChainThor a une précision de ~10s (intervalle de bloc).
///      Les horodatages sont fiables pour l'ordre chronologique, pas pour une
///      précision sous la minute.
contract BatchRegistry is IBatchRegistry {
    IAccessControl public immutable roleManager;

    bytes32 private constant PRODUCER_ROLE    = keccak256("PRODUCER_ROLE");
    bytes32 private constant PROCESSOR_ROLE   = keccak256("PROCESSOR_ROLE");
    bytes32 private constant LOGISTICIAN_ROLE = keccak256("LOGISTICIAN_ROLE");
    bytes32 private constant DISTRIBUTOR_ROLE = keccak256("DISTRIBUTOR_ROLE");

    mapping(bytes32 => BatchInfo) private _batches;
    uint256 private _nonce;

    constructor(address _roleManager) {
        roleManager = IAccessControl(_roleManager);
    }

    // ──────────────────────────────────────────────
    // Modifiers
    // ──────────────────────────────────────────────

    modifier onlyRole(bytes32 role) {
        require(
            roleManager.hasRole(role, msg.sender),
            "BatchRegistry: unauthorized"
        );
        _;
    }

    modifier exists(bytes32 batchId) {
        require(
            _batches[batchId].batchId != bytes32(0),
            "BatchRegistry: batch not found"
        );
        _;
    }

    // ──────────────────────────────────────────────
    // Write functions
    // ──────────────────────────────────────────────

    function createBatch(
        string    calldata productType,
        string    calldata parcelId,
        uint256            harvestDate,
        string    calldata ipfsRef,
        bytes32[] calldata parentIds
    ) external onlyRole(PRODUCER_ROLE) returns (bytes32 batchId) {
        batchId = _genId();

        BatchInfo storage b = _batches[batchId];
        b.batchId     = batchId;
        b.creator     = msg.sender;
        b.productType = productType;
        b.parcelId    = parcelId;
        b.harvestDate = harvestDate == 0 ? block.timestamp : harvestDate;
        b.ipfsRef     = ipfsRef;

        if (parentIds.length > 0) {
            b.parentIds = parentIds;
            for (uint256 i = 0; i < parentIds.length; i++) {
                require(
                    _batches[parentIds[i]].batchId != bytes32(0),
                    "BatchRegistry: parent not found"
                );
                _batches[parentIds[i]].childIds.push(batchId);
            }
        }

        b.history.push(_makeCheckpoint(CheckpointType.CREATION, ipfsRef, ""));

        emit BatchCreated(batchId, msg.sender, productType);
        emit CheckpointAdded(batchId, uint8(CheckpointType.CREATION), msg.sender, block.timestamp);
    }

    /// Transformation / merge : N lots → 1 nouveau lot.
    /// Pour une transformation simple (N=1), BatchMerged n'est pas émis.
    function addTransformationCheckpoint(
        bytes32[] calldata inputBatchIds,
        string    calldata productType,
        string    calldata ipfsRef,
        string    calldata process
    ) external onlyRole(PROCESSOR_ROLE) returns (bytes32 outputBatchId) {
        require(inputBatchIds.length > 0, "BatchRegistry: empty inputs");

        for (uint256 i = 0; i < inputBatchIds.length; i++) {
            require(
                _batches[inputBatchIds[i]].batchId != bytes32(0),
                "BatchRegistry: input not found"
            );
        }

        outputBatchId = _genId();

        BatchInfo storage out = _batches[outputBatchId];
        out.batchId     = outputBatchId;
        out.creator     = msg.sender;
        out.productType = productType;
        out.harvestDate = block.timestamp;
        out.ipfsRef     = ipfsRef;
        out.parentIds   = inputBatchIds;

        for (uint256 i = 0; i < inputBatchIds.length; i++) {
            _batches[inputBatchIds[i]].childIds.push(outputBatchId);
        }

        bytes memory extra = abi.encode(inputBatchIds, process);
        out.history.push(_makeCheckpoint(CheckpointType.TRANSFORMATION, ipfsRef, extra));

        emit BatchCreated(outputBatchId, msg.sender, productType);
        if (inputBatchIds.length > 1) {
            emit BatchMerged(inputBatchIds, outputBatchId);
        }
        emit CheckpointAdded(
            outputBatchId,
            uint8(CheckpointType.TRANSFORMATION),
            msg.sender,
            block.timestamp
        );
    }

    /// Split : 1 lot → N lots enfants (minimum 2).
    function splitBatch(
        bytes32        parentBatchId,
        SplitParams[] calldata children
    ) external onlyRole(PROCESSOR_ROLE) exists(parentBatchId)
      returns (bytes32[] memory childBatchIds)
    {
        require(children.length >= 2, "BatchRegistry: split requires at least 2 children");

        childBatchIds = new bytes32[](children.length);

        for (uint256 i = 0; i < children.length; i++) {
            bytes32 childId = _genId();
            childBatchIds[i] = childId;

            BatchInfo storage child = _batches[childId];
            child.batchId     = childId;
            child.creator     = msg.sender;
            child.productType = children[i].productType;
            child.parcelId    = children[i].parcelId;
            child.harvestDate = block.timestamp;
            child.ipfsRef     = children[i].ipfsRef;
            child.parentIds   = new bytes32[](1);
            child.parentIds[0] = parentBatchId;

            _batches[parentBatchId].childIds.push(childId);

            child.history.push(
                _makeCheckpoint(CheckpointType.CREATION, children[i].ipfsRef, "")
            );

            emit BatchCreated(childId, msg.sender, children[i].productType);
            emit CheckpointAdded(
                childId,
                uint8(CheckpointType.CREATION),
                msg.sender,
                block.timestamp
            );
        }

        emit BatchSplit(parentBatchId, childBatchIds);
    }

    /// extraData encodé : abi.encode(int16 tempMin, int16 tempMax, uint32 durationMinutes)
    function addTransportCheckpoint(
        bytes32 batchId,
        int16   tempMin,
        int16   tempMax,
        uint32  durationMinutes,
        string calldata ipfsRef
    ) external onlyRole(LOGISTICIAN_ROLE) exists(batchId) {
        bytes memory extra = abi.encode(tempMin, tempMax, durationMinutes);
        _batches[batchId].history.push(
            _makeCheckpoint(CheckpointType.TRANSPORT, ipfsRef, extra)
        );
        emit CheckpointAdded(
            batchId,
            uint8(CheckpointType.TRANSPORT),
            msg.sender,
            block.timestamp
        );
    }

    /// extraData encodé : abi.encode(string storeId, string location)
    function addReceptionCheckpoint(
        bytes32 batchId,
        string calldata storeId,
        string calldata location,
        string calldata ipfsRef
    ) external onlyRole(DISTRIBUTOR_ROLE) exists(batchId) {
        bytes memory extra = abi.encode(storeId, location);
        _batches[batchId].history.push(
            _makeCheckpoint(CheckpointType.RECEPTION, ipfsRef, extra)
        );
        emit CheckpointAdded(
            batchId,
            uint8(CheckpointType.RECEPTION),
            msg.sender,
            block.timestamp
        );
    }

    // ──────────────────────────────────────────────
    // Read functions (vue publique, sans frais)
    // ──────────────────────────────────────────────

    function getBatchHistory(bytes32 batchId)
        external view
        exists(batchId)
        returns (BatchInfo memory)
    {
        return _batches[batchId];
    }

    // ──────────────────────────────────────────────
    // Internal helpers
    // ──────────────────────────────────────────────

    function _genId() private returns (bytes32) {
        return keccak256(abi.encodePacked(msg.sender, block.timestamp, _nonce++));
    }

    function _makeCheckpoint(
        CheckpointType cpType,
        string memory  ipfsRef,
        bytes memory   extraData
    ) private view returns (Checkpoint memory) {
        return Checkpoint({
            cpType:    cpType,
            actor:     msg.sender,
            timestamp: block.timestamp,
            ipfsRef:   ipfsRef,
            extraData: extraData
        });
    }
}
