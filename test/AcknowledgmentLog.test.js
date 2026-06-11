import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { network } from "hardhat";

async function setupAcknowledgmentLog() {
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

  const acknowledgmentLog = await viem.deployContract("AcknowledgmentLog", [roleManager.address], {
    client: { wallet: admin }
  });

  const acknowledgmentLogAsProfessor = await viem.getContractAt("AcknowledgmentLog", acknowledgmentLog.address, {
    client: { wallet: professor }
  });
  const acknowledgmentLogAsStudent = await viem.getContractAt("AcknowledgmentLog", acknowledgmentLog.address, {
    client: { wallet: studentMF1 }
  });
  const acknowledgmentLogAsOutsider = await viem.getContractAt("AcknowledgmentLog", acknowledgmentLog.address, {
    client: { wallet: outsider }
  });

  return {
    connection,
    viem,
    publicClient,
    acknowledgmentLog,
    acknowledgmentLogAsProfessor,
    acknowledgmentLogAsStudent,
    acknowledgmentLogAsOutsider,
    studentMF1
  };
}

async function waitForTx(publicClient, txHash) {
  await publicClient.waitForTransactionReceipt({ hash: txHash });
}

async function withAcknowledgmentLog(testFn) {
  const context = await setupAcknowledgmentLog();

  try {
    await testFn(context);
  } finally {
    await context.connection.close();
  }
}

describe("AcknowledgmentLog", () => {
  it("student can acknowledge an announcement", async () => {
    await withAcknowledgmentLog(async ({ acknowledgmentLog, acknowledgmentLogAsStudent, publicClient, studentMF1 }) => {
      await waitForTx(publicClient, await acknowledgmentLogAsStudent.write.acknowledge([1n]));

      assert.equal(await acknowledgmentLog.read.hasAcknowledged([1n, studentMF1.account.address]), true);
    });
  });

  it("professor cannot acknowledge an announcement", async () => {
    await withAcknowledgmentLog(async ({ viem, acknowledgmentLogAsProfessor }) => {
      await viem.assertions.revertWith(
        acknowledgmentLogAsProfessor.write.acknowledge([1n]),
        "AcknowledgmentLog: caller is not student"
      );
    });
  });

  it("non-role user cannot acknowledge an announcement", async () => {
    await withAcknowledgmentLog(async ({ viem, acknowledgmentLogAsOutsider }) => {
      await viem.assertions.revertWith(
        acknowledgmentLogAsOutsider.write.acknowledge([1n]),
        "AcknowledgmentLog: caller is not student"
      );
    });
  });

  it("student cannot acknowledge the same announcement twice", async () => {
    await withAcknowledgmentLog(async ({ viem, acknowledgmentLogAsStudent, publicClient }) => {
      await waitForTx(publicClient, await acknowledgmentLogAsStudent.write.acknowledge([1n]));

      await viem.assertions.revertWith(
        acknowledgmentLogAsStudent.write.acknowledge([1n]),
        "AcknowledgmentLog: announcement already acknowledged"
      );
    });
  });

  it("hasAcknowledged returns true after acknowledgement", async () => {
    await withAcknowledgmentLog(async ({ acknowledgmentLog, acknowledgmentLogAsStudent, publicClient, studentMF1 }) => {
      await waitForTx(publicClient, await acknowledgmentLogAsStudent.write.acknowledge([1n]));

      assert.equal(await acknowledgmentLog.read.hasAcknowledged([1n, studentMF1.account.address]), true);
    });
  });

  it("getAcknowledgmentTimestamp returns a timestamp greater than zero", async () => {
    await withAcknowledgmentLog(async ({ acknowledgmentLog, acknowledgmentLogAsStudent, publicClient, studentMF1 }) => {
      await waitForTx(publicClient, await acknowledgmentLogAsStudent.write.acknowledge([1n]));

      const timestamp = await acknowledgmentLog.read.getAcknowledgmentTimestamp([1n, studentMF1.account.address]);

      assert.equal(timestamp > 0n, true);
    });
  });

  it("acknowledgement emits Acknowledged event", async () => {
    await withAcknowledgmentLog(async ({ viem, acknowledgmentLog, acknowledgmentLogAsStudent }) => {
      await viem.assertions.emit(
        acknowledgmentLogAsStudent.write.acknowledge([1n]),
        acknowledgmentLog,
        "Acknowledged"
      );
    });
  });
});
