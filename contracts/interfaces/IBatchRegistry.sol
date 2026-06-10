// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IBatchRegistry {
    // ──────────────────────────────────────────────
    // Types
    // ──────────────────────────────────────────────

    enum CheckpointType {
        CREATION,        // 0 — producteur
        TRANSFORMATION,  // 1 — transformateur (crée un nouveau lot)
        TRANSPORT,       // 2 — logisticien
        RECEPTION        // 3 — distributeur
    }

    struct Checkpoint {
        CheckpointType cpType;
        address        actor;
        uint256        timestamp;
        string         ipfsRef;   // hash IPFS des documents associés
        bytes          extraData; // données ABI-encodées selon le type (voir BatchRegistry)
    }

    struct BatchInfo {
        bytes32      batchId;
        address      creator;
        string       productType;
        string       parcelId;
        uint256      harvestDate;
        string       ipfsRef;
        bytes32[]    parentIds;  // lots sources (split : 1 parent, merge : N parents)
        bytes32[]    childIds;   // lots dérivés
        Checkpoint[] history;
    }

    // Paramètres pour créer un enfant lors d'un split
    struct SplitParams {
        string productType;
        string parcelId;
        string ipfsRef;
    }

    // ──────────────────────────────────────────────
    // Events
    // ──────────────────────────────────────────────

    event BatchCreated(
        bytes32 indexed batchId,
        address indexed creator,
        string          productType
    );

    event CheckpointAdded(
        bytes32 indexed batchId,
        uint8   indexed cpType,
        address         actor,
        uint256         timestamp
    );

    event BatchSplit(
        bytes32 indexed parentId,
        bytes32[]       childIds
    );

    event BatchMerged(
        bytes32[]       parentIds,
        bytes32 indexed outputId
    );

    // ──────────────────────────────────────────────
    // Write functions
    // ──────────────────────────────────────────────

    /// Crée un nouveau lot de production.
    /// @param parentIds  Vide pour une création fraîche ; renseigné si ce lot est
    ///                   issu d'un producteur qui livre en plusieurs batches.
    function createBatch(
        string   calldata productType,
        string   calldata parcelId,
        uint256           harvestDate,
        string   calldata ipfsRef,
        bytes32[] calldata parentIds
    ) external returns (bytes32 batchId);

    /// Transformation : N lots d'entrée → 1 lot de sortie (merge ou simple transformation).
    /// Crée le lot de sortie et lui associe les lots d'entrée comme parents.
    function addTransformationCheckpoint(
        bytes32[] calldata inputBatchIds,
        string    calldata productType,
        string    calldata ipfsRef,
        string    calldata process
    ) external returns (bytes32 outputBatchId);

    /// Split : 1 lot → N lots enfants (ex : 1 palette → N cartons).
    function splitBatch(
        bytes32        parentBatchId,
        SplitParams[] calldata children
    ) external returns (bytes32[] memory childBatchIds);

    /// Checkpoint de transport (logisticien).
    /// extraData encodé : (int16 tempMin, int16 tempMax, uint32 durationMinutes)
    function addTransportCheckpoint(
        bytes32 batchId,
        int16   tempMin,
        int16   tempMax,
        uint32  durationMinutes,
        string calldata ipfsRef
    ) external;

    /// Checkpoint de réception en magasin (distributeur).
    /// extraData encodé : (string storeId, string location)
    function addReceptionCheckpoint(
        bytes32 batchId,
        string calldata storeId,
        string calldata location,
        string calldata ipfsRef
    ) external;

    // ──────────────────────────────────────────────
    // Read functions (sans frais, publiques)
    // ──────────────────────────────────────────────

    function getBatchHistory(bytes32 batchId)
        external view returns (BatchInfo memory);
}
