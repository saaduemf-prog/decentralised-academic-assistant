import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { network } from "hardhat";
import { keccak256, toBytes } from "viem";

const contentHash = keccak256(toBytes("Blockchain exam is scheduled for June 12."));
const wrongHash = keccak256(toBytes("Wrong announcement content."));

async function setupAnnouncementLog() {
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

  const announcementLog = await viem.deployContract("AnnouncementLog", [roleManager.address], {
    client: { wallet: admin }
  });

  const announcementLogAsProfessor = await viem.getContractAt("AnnouncementLog", announcementLog.address, {
    client: { wallet: professor }
  });
  const announcementLogAsStudent = await viem.getContractAt("AnnouncementLog", announcementLog.address, {
    client: { wallet: studentMF1 }
  });
  const announcementLogAsOutsider = await viem.getContractAt("AnnouncementLog", announcementLog.address, {
    client: { wallet: outsider }
  });

  return {
    connection,
    viem,
    publicClient,
    announcementLog,
    announcementLogAsProfessor,
    announcementLogAsStudent,
    announcementLogAsOutsider,
    professor,
    studentMF1,
    outsider
  };
}

async function waitForTx(publicClient, txHash) {
  await publicClient.waitForTransactionReceipt({ hash: txHash });
}

async function withAnnouncementLog(testFn) {
  const context = await setupAnnouncementLog();

  try {
    await testFn(context);
  } finally {
    await context.connection.close();
  }
}

describe("AnnouncementLog", () => {
  it("professor can publish an announcement", async () => {
    await withAnnouncementLog(async ({ announcementLog, announcementLogAsProfessor, publicClient }) => {
      await waitForTx(
        publicClient,
        await announcementLogAsProfessor.write.publishAnnouncement([contentHash, "Exam", "MF1"])
      );

      assert.equal(await announcementLog.read.announcementCount(), 1n);
    });
  });

  it("student cannot publish an announcement", async () => {
    await withAnnouncementLog(async ({ viem, announcementLogAsStudent }) => {
      await viem.assertions.revertWith(
        announcementLogAsStudent.write.publishAnnouncement([contentHash, "Exam", "MF1"]),
        "AnnouncementLog: caller is not professor"
      );
    });
  });

  it("non-role user cannot publish an announcement", async () => {
    await withAnnouncementLog(async ({ viem, announcementLogAsOutsider }) => {
      await viem.assertions.revertWith(
        announcementLogAsOutsider.write.publishAnnouncement([contentHash, "Exam", "MF1"]),
        "AnnouncementLog: caller is not professor"
      );
    });
  });

  it("published announcement stores correct metadata", async () => {
    await withAnnouncementLog(async ({ announcementLog, announcementLogAsProfessor, publicClient, professor }) => {
      await waitForTx(
        publicClient,
        await announcementLogAsProfessor.write.publishAnnouncement([contentHash, "Exam", "MF1"])
      );

      const announcement = await announcementLog.read.getAnnouncement([1n]);

      assert.equal(announcement[0], 1n);
      assert.equal(announcement[1], contentHash);
      assert.equal(announcement[2], "Exam");
      assert.equal(announcement[3], "MF1");
      assert.equal(announcement[4] > 0n, true);
      assert.equal(announcement[5].toLowerCase(), professor.account.address.toLowerCase());
    });
  });

  it("verifyAnnouncement returns true for the correct hash", async () => {
    await withAnnouncementLog(async ({ announcementLog, announcementLogAsProfessor, publicClient }) => {
      await waitForTx(
        publicClient,
        await announcementLogAsProfessor.write.publishAnnouncement([contentHash, "Exam", "MF1"])
      );

      assert.equal(await announcementLog.read.verifyAnnouncement([1n, contentHash]), true);
    });
  });

  it("verifyAnnouncement returns false for a wrong hash", async () => {
    await withAnnouncementLog(async ({ announcementLog, announcementLogAsProfessor, publicClient }) => {
      await waitForTx(
        publicClient,
        await announcementLogAsProfessor.write.publishAnnouncement([contentHash, "Exam", "MF1"])
      );

      assert.equal(await announcementLog.read.verifyAnnouncement([1n, wrongHash]), false);
    });
  });

  it("publishing emits AnnouncementPublished event", async () => {
    await withAnnouncementLog(async ({ viem, announcementLog, announcementLogAsProfessor }) => {
      await viem.assertions.emit(
        announcementLogAsProfessor.write.publishAnnouncement([contentHash, "Exam", "MF1"]),
        announcementLog,
        "AnnouncementPublished"
      );
    });
  });
});
