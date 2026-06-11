import path from "node:path";

import {
  acknowledgeAnnouncementOnChain,
  getAcknowledgmentTimestampOnChain,
  getUserGroup,
  hasAcknowledgedOnChain,
  isStudent
} from "../services/blockchain.service.js";
import { readJson } from "../services/storage.service.js";

const ANNOUNCEMENTS_FILE = path.resolve(process.cwd(), "src/data/announcements.json");
const USERS_FILE = path.resolve(process.cwd(), "src/data/users.json");

function parseAnnouncementId(value) {
  const announcementId = Number(value);

  if (!Number.isInteger(announcementId) || announcementId <= 0) {
    return null;
  }

  return announcementId;
}

function isRelevantForGroup(announcement, group) {
  return announcement.targetGroup === group || announcement.targetGroup === "all";
}

async function getLocalAnnouncement(localAnnouncementId) {
  const announcements = await readJson(ANNOUNCEMENTS_FILE);
  return announcements.find((announcement) => {
    return Number(announcement.id) === localAnnouncementId;
  });
}

function getOnChainAnnouncementId(announcement) {
  return Number(announcement.onChainAnnouncementId || announcement.id);
}

function validateStudentAddress(studentAddress) {
  return typeof studentAddress === "string" && studentAddress.trim() !== "";
}

export async function acknowledgeAnnouncement(req, res) {
  try {
    const localAnnouncementId = parseAnnouncementId(req.params.announcementId);

    if (localAnnouncementId === null) {
      return res.status(400).json({
        success: false,
        error: "Invalid announcementId"
      });
    }

    if (!validateStudentAddress(req.body.studentAddress)) {
      return res.status(400).json({
        success: false,
        error: "Missing required field(s): studentAddress"
      });
    }

    const studentAddress = req.body.studentAddress.trim();

    if (!(await isStudent(studentAddress))) {
      return res.status(403).json({
        success: false,
        error: "studentAddress is not a student"
      });
    }

    const announcement = await getLocalAnnouncement(localAnnouncementId);

    if (announcement === undefined) {
      return res.status(404).json({
        success: false,
        error: "Announcement not found"
      });
    }

    const studentGroup = await getUserGroup(studentAddress);

    if (!isRelevantForGroup(announcement, studentGroup)) {
      return res.status(403).json({
        success: false,
        message: "Student group is not allowed to acknowledge this announcement",
        studentGroup,
        targetGroup: announcement.targetGroup
      });
    }

    const onChainAnnouncementId = getOnChainAnnouncementId(announcement);
    const alreadyAcknowledged = await hasAcknowledgedOnChain(onChainAnnouncementId, studentAddress);

    if (alreadyAcknowledged) {
      return res.status(409).json({
        success: false,
        message: "Announcement already acknowledged"
      });
    }

    const onChainResult = await acknowledgeAnnouncementOnChain({
      announcementId: onChainAnnouncementId,
      studentAddress
    });

    return res.status(201).json({
      success: true,
      announcementId: localAnnouncementId,
      onChainAnnouncementId,
      studentAddress,
      signerAddress: onChainResult.signerAddress,
      transactionHash: onChainResult.transactionHash,
      timestamp: onChainResult.timestamp,
      timestampIso: onChainResult.timestampIso,
      alreadyAcknowledged: false
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

export async function getStudentAcknowledgmentStatus(req, res) {
  try {
    const localAnnouncementId = parseAnnouncementId(req.params.announcementId);

    if (localAnnouncementId === null) {
      return res.status(400).json({
        success: false,
        error: "Invalid announcementId"
      });
    }

    if (!validateStudentAddress(req.params.studentAddress)) {
      return res.status(400).json({
        success: false,
        error: "Invalid studentAddress"
      });
    }

    const announcement = await getLocalAnnouncement(localAnnouncementId);

    if (announcement === undefined) {
      return res.status(404).json({
        success: false,
        error: "Announcement not found"
      });
    }

    const studentAddress = req.params.studentAddress.trim();
    const onChainAnnouncementId = getOnChainAnnouncementId(announcement);
    const hasAcknowledged = await hasAcknowledgedOnChain(onChainAnnouncementId, studentAddress);
    const timestampInfo = await getAcknowledgmentTimestampOnChain(onChainAnnouncementId, studentAddress);

    return res.json({
      success: true,
      announcementId: localAnnouncementId,
      onChainAnnouncementId,
      studentAddress,
      hasAcknowledged,
      ...timestampInfo
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

export async function getAcknowledgmentsForAnnouncement(req, res) {
  try {
    const localAnnouncementId = parseAnnouncementId(req.params.announcementId);

    if (localAnnouncementId === null) {
      return res.status(400).json({
        success: false,
        error: "Invalid announcementId"
      });
    }

    const announcement = await getLocalAnnouncement(localAnnouncementId);

    if (announcement === undefined) {
      return res.status(404).json({
        success: false,
        error: "Announcement not found"
      });
    }

    const users = await readJson(USERS_FILE);
    const knownStudents = users.filter((user) => user.role === "STUDENT");
    const onChainAnnouncementId = getOnChainAnnouncementId(announcement);
    const statuses = await Promise.all(
      knownStudents.map(async (student) => {
        const hasAcknowledged = await hasAcknowledgedOnChain(
          onChainAnnouncementId,
          student.walletAddress
        );
        const timestampInfo = await getAcknowledgmentTimestampOnChain(
          onChainAnnouncementId,
          student.walletAddress
        );

        return {
          studentAddress: student.walletAddress,
          group: student.group,
          hasAcknowledged,
          ...timestampInfo
        };
      })
    );

    return res.json({
      success: true,
      announcementId: localAnnouncementId,
      onChainAnnouncementId,
      acknowledgments: statuses
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}
