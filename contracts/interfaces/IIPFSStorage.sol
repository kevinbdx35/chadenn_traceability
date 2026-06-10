// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// Interface mockable pour le stockage IPFS.
/// Les implémentations concrètes (pinning service, nœud local) sont hors-chain ;
/// seul le CID résultant est stocké on-chain.
interface IIPFSStorage {
    function store(bytes calldata data) external returns (string memory cid);
    function retrieve(string calldata cid) external view returns (bytes memory data);
}
