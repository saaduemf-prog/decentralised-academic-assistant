import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { network } from "hardhat";

async function setupRoleManager() {
  const connection = await network.create();
  const { viem } = connection;
  const [admin, professor, studentMF1, studentMF2, outsider] = await viem.getWalletClients();
  const publicClient = await viem.getPublicClient();
  const roleManager = await viem.deployContract("RoleManager", [], {
    client: { wallet: admin }
  });

  return { connection, viem, publicClient, roleManager, admin, professor, studentMF1, studentMF2, outsider };
}

async function waitForTx(publicClient, txHash) {
  await publicClient.waitForTransactionReceipt({ hash: txHash });
}

async function withRoleManager(testFn) {
  const context = await setupRoleManager();

  try {
    await testFn(context);
  } finally {
    await context.connection.close();
  }
}

describe("RoleManager", () => {
  it("deployer should be admin", async () => {
    await withRoleManager(async ({ roleManager, admin }) => {
      assert.equal(await roleManager.read.isAdmin([admin.account.address]), true);
    });
  });

  it("admin can assign professor role", async () => {
    await withRoleManager(async ({ roleManager, publicClient, professor }) => {
      await waitForTx(publicClient, await roleManager.write.assignProfessor([professor.account.address]));

      assert.equal(await roleManager.read.isProfessor([professor.account.address]), true);
    });
  });

  it("admin can assign student role", async () => {
    await withRoleManager(async ({ roleManager, publicClient, studentMF1 }) => {
      await waitForTx(publicClient, await roleManager.write.assignStudent([studentMF1.account.address]));

      assert.equal(await roleManager.read.isStudent([studentMF1.account.address]), true);
    });
  });

  it("admin can assign group to student", async () => {
    await withRoleManager(async ({ roleManager, publicClient, studentMF1 }) => {
      await waitForTx(publicClient, await roleManager.write.assignStudent([studentMF1.account.address]));
      await waitForTx(publicClient, await roleManager.write.assignGroup([studentMF1.account.address, "MF1"]));

      assert.equal(await roleManager.read.getUserGroup([studentMF1.account.address]), "MF1");
    });
  });

  it("non-admin cannot assign roles", async () => {
    await withRoleManager(async ({ viem, roleManager, professor, outsider }) => {
      const roleManagerAsOutsider = await viem.getContractAt("RoleManager", roleManager.address, {
        client: { wallet: outsider }
      });

      await viem.assertions.revertWith(
        roleManagerAsOutsider.write.assignProfessor([professor.account.address]),
        "RoleManager: caller is not admin"
      );
    });
  });

  it("getUserGroup returns the correct group", async () => {
    await withRoleManager(async ({ roleManager, publicClient, studentMF2 }) => {
      await waitForTx(publicClient, await roleManager.write.assignStudent([studentMF2.account.address]));
      await waitForTx(publicClient, await roleManager.write.assignGroup([studentMF2.account.address, "MF2"]));

      assert.equal(await roleManager.read.getUserGroup([studentMF2.account.address]), "MF2");
    });
  });

  it("isAdmin, isProfessor, and isStudent return correct values", async () => {
    await withRoleManager(async ({ roleManager, publicClient, admin, professor, studentMF1, outsider }) => {
      await waitForTx(publicClient, await roleManager.write.assignProfessor([professor.account.address]));
      await waitForTx(publicClient, await roleManager.write.assignStudent([studentMF1.account.address]));

      assert.equal(await roleManager.read.isAdmin([admin.account.address]), true);
      assert.equal(await roleManager.read.isProfessor([professor.account.address]), true);
      assert.equal(await roleManager.read.isStudent([studentMF1.account.address]), true);
      assert.equal(await roleManager.read.isAdmin([outsider.account.address]), false);
      assert.equal(await roleManager.read.isProfessor([outsider.account.address]), false);
      assert.equal(await roleManager.read.isStudent([outsider.account.address]), false);
    });
  });
});
