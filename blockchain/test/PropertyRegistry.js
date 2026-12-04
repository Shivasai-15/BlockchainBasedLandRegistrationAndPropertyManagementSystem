const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("PropertyRegistry", function () {
  async function deployRegistry() {
    const [registrar, citizen, nextOwner, secondRegistrar] = await ethers.getSigners();
    const registry = await ethers.deployContract("PropertyRegistry");
    await registry.waitForDeployment();
    return { registry, registrar, citizen, nextOwner, secondRegistrar };
  }

  it("allows only an authorized registrar to register an opaque property", async function () {
    const { registry, citizen } = await deployRegistry();
    const propertyReference = ethers.id("opaque-property-reference");
    const ownerReference = ethers.id("opaque-owner-reference");
    const documentHash = ethers.id("encrypted-document-hash");

    await expect(
      registry.connect(citizen).registerProperty(propertyReference, ownerReference, documentHash),
    ).to.be.revertedWith("Only authorized registrar");
    await expect(registry.registerProperty(propertyReference, ownerReference, documentHash))
      .to.emit(registry, "PropertyRegistered")
      .withArgs(propertyReference, ownerReference, documentHash);

    expect(await registry.verifyProperty(propertyReference)).to.deep.equal([
      true,
      ownerReference,
      documentHash,
    ]);
    await expect(
      registry.registerProperty(propertyReference, ownerReference, documentHash),
    ).to.be.revertedWith("Property already registered");
  });

  it("transfers ownership only through a registrar and tracks opaque history", async function () {
    const { registry, citizen, nextOwner, secondRegistrar } = await deployRegistry();
    const propertyReference = ethers.id("property-for-transfer");
    const ownerReference = ethers.id("initial-owner-reference");
    const nextOwnerReference = ethers.id("next-owner-reference");
    const documentHash = ethers.id("encrypted-document-hash");

    await registry.registerProperty(propertyReference, ownerReference, documentHash);
    await expect(
      registry.connect(citizen).transferOwnership(propertyReference, nextOwnerReference),
    ).to.be.revertedWith("Only authorized registrar");
    await expect(
      registry.transferOwnership(propertyReference, nextOwnerReference),
    ).to.emit(registry, "OwnershipTransferred")
      .withArgs(propertyReference, ownerReference, nextOwnerReference);
    expect(await registry.getPropertyHistory(propertyReference)).to.deep.equal([
      ownerReference,
      nextOwnerReference,
    ]);
    expect((await registry.verifyProperty(propertyReference))[1]).to.equal(nextOwnerReference);

    await expect(
      registry.transferOwnership(propertyReference, nextOwnerReference),
    ).to.be.revertedWith("New owner is already current owner");

    await registry.setRegistrar(secondRegistrar.address, true);
    await registry.connect(secondRegistrar).transferOwnership(propertyReference, ownerReference);
    expect((await registry.getPropertyHistory(propertyReference))).to.have.length(3);

    await registry.setRegistrar(secondRegistrar.address, false);
    await expect(
      registry.connect(secondRegistrar).transferOwnership(propertyReference, nextOwnerReference),
    ).to.be.revertedWith("Only authorized registrar");
  });

  it("updates document hashes only for registered properties and registrars", async function () {
    const { registry, citizen } = await deployRegistry();
    const propertyReference = ethers.id("property-for-document-update");
    const ownerReference = ethers.id("owner-reference");
    const initialHash = ethers.id("initial-encrypted-hash");
    const updatedHash = ethers.id("updated-encrypted-hash");

    await expect(
      registry.updateDocumentHash(propertyReference, updatedHash),
    ).to.be.revertedWith("Property is not registered");
    await registry.registerProperty(propertyReference, ownerReference, initialHash);
    await expect(
      registry.connect(citizen).updateDocumentHash(propertyReference, updatedHash),
    ).to.be.revertedWith("Only authorized registrar");
    await expect(registry.updateDocumentHash(propertyReference, updatedHash))
      .to.emit(registry, "DocumentHashUpdated")
      .withArgs(propertyReference, updatedHash);
    expect((await registry.verifyProperty(propertyReference))[2]).to.equal(updatedHash);
  });

  it("rejects zero references and unregistered transfers", async function () {
    const { registry } = await deployRegistry();
    const propertyReference = ethers.id("unregistered-property");
    const ownerReference = ethers.id("owner-reference");
    const documentHash = ethers.id("document-hash");

    await expect(
      registry.registerProperty(ethers.ZeroHash, ownerReference, documentHash),
    ).to.be.revertedWith("Property reference cannot be zero");
    await expect(
      registry.registerProperty(propertyReference, ethers.ZeroHash, documentHash),
    ).to.be.revertedWith("Owner reference cannot be zero");
    await expect(
      registry.registerProperty(propertyReference, ownerReference, ethers.ZeroHash),
    ).to.be.revertedWith("Document hash cannot be zero");
    await expect(
      registry.transferOwnership(propertyReference, ownerReference),
    ).to.be.revertedWith("Property is not registered");
  });
});
