import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { network } from "hardhat";
import { keccak256, toBytes } from "viem";

const fileHash = keccak256(toBytes("course-document-v1.pdf"));
const unregisteredHash = keccak256(toBytes("unregistered-document.pdf"));

async function setupDocumentRegistry() {
  const connection = await network.create();
  const { viem } = connection;
  const [admin, professor, studentMF1, studentMF2, outsider] = await viem.getWalletClients();
  const publicClient = await viem.getPublicClient();
  const roleManager = await viem.deployContract("RoleManager", [], {
    client: { wallet: admin }
  });

  await waitForTx(publicClient, await roleManager.write.assignProfessor([professor.account.address]));
  await waitForTx(publicClient, await roleManager.write.assignStudent([studentMF1.account.address]));
  await waitForTx(publicClient, await roleManager.write.assignStudent([studentMF2.account.address]));

  const documentRegistry = await viem.deployContract("DocumentRegistry", [roleManager.address], {
    client: { wallet: admin }
  });

  const documentRegistryAsProfessor = await viem.getContractAt("DocumentRegistry", documentRegistry.address, {
    client: { wallet: professor }
  });
  const documentRegistryAsStudent = await viem.getContractAt("DocumentRegistry", documentRegistry.address, {
    client: { wallet: studentMF1 }
  });
  const documentRegistryAsOutsider = await viem.getContractAt("DocumentRegistry", documentRegistry.address, {
    client: { wallet: outsider }
  });

  return {
    connection,
    viem,
    publicClient,
    documentRegistry,
    documentRegistryAsProfessor,
    documentRegistryAsStudent,
    documentRegistryAsOutsider,
    professor
  };
}

async function waitForTx(publicClient, txHash) {
  await publicClient.waitForTransactionReceipt({ hash: txHash });
}

async function withDocumentRegistry(testFn) {
  const context = await setupDocumentRegistry();

  try {
    await testFn(context);
  } finally {
    await context.connection.close();
  }
}

describe("DocumentRegistry", () => {
  it("professor can register a document", async () => {
    await withDocumentRegistry(async ({ documentRegistry, documentRegistryAsProfessor, publicClient }) => {
      await waitForTx(
        publicClient,
        await documentRegistryAsProfessor.write.registerDocument([fileHash, "blockchain-course.pdf", "MF1"])
      );

      assert.equal(await documentRegistry.read.documentCount(), 1n);
    });
  });

  it("student cannot register a document", async () => {
    await withDocumentRegistry(async ({ viem, documentRegistryAsStudent }) => {
      await viem.assertions.revertWith(
        documentRegistryAsStudent.write.registerDocument([fileHash, "blockchain-course.pdf", "MF1"]),
        "DocumentRegistry: caller is not professor"
      );
    });
  });

  it("non-role user cannot register a document", async () => {
    await withDocumentRegistry(async ({ viem, documentRegistryAsOutsider }) => {
      await viem.assertions.revertWith(
        documentRegistryAsOutsider.write.registerDocument([fileHash, "blockchain-course.pdf", "MF1"]),
        "DocumentRegistry: caller is not professor"
      );
    });
  });

  it("registered document stores correct metadata", async () => {
    await withDocumentRegistry(async ({ documentRegistry, documentRegistryAsProfessor, publicClient, professor }) => {
      await waitForTx(
        publicClient,
        await documentRegistryAsProfessor.write.registerDocument([fileHash, "blockchain-course.pdf", "MF1"])
      );

      const document = await documentRegistry.read.getDocument([1n]);

      assert.equal(document[0], 1n);
      assert.equal(document[1], fileHash);
      assert.equal(document[2], "blockchain-course.pdf");
      assert.equal(document[3], "MF1");
      assert.equal(document[4] > 0n, true);
      assert.equal(document[5].toLowerCase(), professor.account.address.toLowerCase());
    });
  });

  it("verifyDocument returns true for a registered hash", async () => {
    await withDocumentRegistry(async ({ documentRegistry, documentRegistryAsProfessor, publicClient }) => {
      await waitForTx(
        publicClient,
        await documentRegistryAsProfessor.write.registerDocument([fileHash, "blockchain-course.pdf", "MF1"])
      );

      assert.equal(await documentRegistry.read.verifyDocument([fileHash]), true);
    });
  });

  it("verifyDocument returns false for an unregistered hash", async () => {
    await withDocumentRegistry(async ({ documentRegistry }) => {
      assert.equal(await documentRegistry.read.verifyDocument([unregisteredHash]), false);
    });
  });

  it("duplicate document hash is rejected", async () => {
    await withDocumentRegistry(async ({ viem, documentRegistryAsProfessor, publicClient }) => {
      await waitForTx(
        publicClient,
        await documentRegistryAsProfessor.write.registerDocument([fileHash, "blockchain-course.pdf", "MF1"])
      );

      await viem.assertions.revertWith(
        documentRegistryAsProfessor.write.registerDocument([fileHash, "blockchain-course-copy.pdf", "MF1"]),
        "DocumentRegistry: document already registered"
      );
    });
  });

  it("registering emits DocumentRegistered event", async () => {
    await withDocumentRegistry(async ({ viem, documentRegistry, documentRegistryAsProfessor }) => {
      await viem.assertions.emit(
        documentRegistryAsProfessor.write.registerDocument([fileHash, "blockchain-course.pdf", "MF1"]),
        documentRegistry,
        "DocumentRegistered"
      );
    });
  });
});
