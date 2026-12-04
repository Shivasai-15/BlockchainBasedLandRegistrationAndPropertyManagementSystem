// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract PropertyRegistry {
    struct PropertyRecord {
        bool registered;
        bytes32 ownerReference;
        bytes32 documentHash;
        uint64 registeredAt;
        uint64 updatedAt;
    }

    address public owner;
    mapping(address registrar => bool authorized) public isRegistrar;
    mapping(bytes32 propertyReference => PropertyRecord record) private properties;
    mapping(bytes32 propertyReference => bytes32[] ownerReferences) private ownershipHistory;

    event RegistrarUpdated(address indexed registrar, bool authorized);
    event PropertyRegistered(
        bytes32 indexed propertyReference,
        bytes32 indexed ownerReference,
        bytes32 documentHash
    );
    event OwnershipTransferred(
        bytes32 indexed propertyReference,
        bytes32 indexed previousOwnerReference,
        bytes32 indexed newOwnerReference
    );
    event DocumentHashUpdated(bytes32 indexed propertyReference, bytes32 documentHash);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only registry owner");
        _;
    }

    modifier onlyRegistrar() {
        require(isRegistrar[msg.sender], "Only authorized registrar");
        _;
    }

    constructor() {
        owner = msg.sender;
        isRegistrar[msg.sender] = true;
        emit RegistrarUpdated(msg.sender, true);
    }

    function setRegistrar(address registrar, bool authorized) external onlyOwner {
        require(registrar != address(0), "Registrar cannot be zero address");
        isRegistrar[registrar] = authorized;
        emit RegistrarUpdated(registrar, authorized);
    }

    function registerProperty(
        bytes32 propertyReference,
        bytes32 ownerReference,
        bytes32 documentHash
    ) external onlyRegistrar {
        require(propertyReference != bytes32(0), "Property reference cannot be zero");
        require(ownerReference != bytes32(0), "Owner reference cannot be zero");
        require(documentHash != bytes32(0), "Document hash cannot be zero");
        require(!properties[propertyReference].registered, "Property already registered");

        PropertyRecord storage record = properties[propertyReference];
        record.registered = true;
        record.ownerReference = ownerReference;
        record.documentHash = documentHash;
        record.registeredAt = uint64(block.timestamp);
        record.updatedAt = uint64(block.timestamp);
        ownershipHistory[propertyReference].push(ownerReference);

        emit PropertyRegistered(propertyReference, ownerReference, documentHash);
    }

    function transferOwnership(
        bytes32 propertyReference,
        bytes32 newOwnerReference
    ) external onlyRegistrar {
        PropertyRecord storage record = properties[propertyReference];
        require(record.registered, "Property is not registered");
        require(newOwnerReference != bytes32(0), "Owner reference cannot be zero");
        require(record.ownerReference != newOwnerReference, "New owner is already current owner");

        bytes32 previousOwnerReference = record.ownerReference;
        record.ownerReference = newOwnerReference;
        record.updatedAt = uint64(block.timestamp);
        ownershipHistory[propertyReference].push(newOwnerReference);

        emit OwnershipTransferred(propertyReference, previousOwnerReference, newOwnerReference);
    }

    function verifyProperty(
        bytes32 propertyReference
    ) external view returns (bool registered, bytes32 ownerReference, bytes32 documentHash) {
        PropertyRecord storage record = properties[propertyReference];
        return (record.registered, record.ownerReference, record.documentHash);
    }

    function getPropertyHistory(
        bytes32 propertyReference
    ) external view returns (bytes32[] memory ownerReferences) {
        return ownershipHistory[propertyReference];
    }

    function updateDocumentHash(
        bytes32 propertyReference,
        bytes32 newDocumentHash
    ) external onlyRegistrar {
        PropertyRecord storage record = properties[propertyReference];
        require(record.registered, "Property is not registered");
        require(newDocumentHash != bytes32(0), "Document hash cannot be zero");

        record.documentHash = newDocumentHash;
        record.updatedAt = uint64(block.timestamp);
        emit DocumentHashUpdated(propertyReference, newDocumentHash);
    }
}
