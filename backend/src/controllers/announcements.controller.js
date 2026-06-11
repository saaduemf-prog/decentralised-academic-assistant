import path from "node:path";

import {
  getUserGroup,
  isProfessor,
  publishAnnouncementOnChain,
  verifyAnnouncementOnChain
} from "../services/blockchain.service.js";
import { hashText } from "../services/hash.service.js";
import { readJson, writeJson } from "../services/storage.service.js";

const ANNOUNCEMENTS_FILE = path.resolve(process.cwd(), "src/data/announcements.json");

function getNextLocalId(announcements) {
  return announcements.reduce((maxId, announcement) => {
    return Math.max(maxId, Number(announcement.id || 0));
  }, 0) + 1;
}

function isRelevantForGroup(announcement, group) {
  return announcement.targetGroup === group || announcement.targetGroup === "all";
}

function validatePublishBody(body) {
  const requiredFields = ["publisherAddress", "content", "category", "targetGroup"];
  const missingFields = requiredFields.filter((field) => {
    return typeof body[field] !== "string" || body[field].trim() === "";
  });

  if (missingFields.length > 0) {
    return `Missing required field(s): ${missingFields.join(", ")}`;
  }

  return null;
}

export async function createAnnouncement(req, res) {
  try {
    const validationError = validatePublishBody(req.body);

    if (validationError !== null) {
      return res.status(400).json({ success: false, error: validationError });
    }

    const publisherAddress = req.body.publisherAddress.trim();
    const content = req.body.content.trim();
    const category = req.body.category.trim();
    const targetGroup = req.body.targetGroup.trim();

    if (!(await isProfessor(publisherAddress))) {
      return res.status(403).json({
        success: false,
        error: "publisherAddress is not a professor"
      });
    }

    const contentHash = hashText(content);
    const onChainResult = await publishAnnouncementOnChain({
      contentHash,
      category,
      targetGroup,
      expectedPublisherAddress: publisherAddress
    });

    const announcements = await readJson(ANNOUNCEMENTS_FILE);
    const localId = getNextLocalId(announcements);
    const announcement = {
      id: localId,
      onChainAnnouncementId: onChainResult.onChainAnnouncementId,
      publisherAddress,
      signerAddress: onChainResult.signerAddress,
      content,
      contentHash,
      category,
      targetGroup,
      transactionHash: onChainResult.transactionHash,
      createdAt: new Date().toISOString()
    };

    announcements.push(announcement);
    await writeJson(ANNOUNCEMENTS_FILE, announcements);

    return res.status(201).json({
      success: true,
      localAnnouncementId: localId,
      onChainAnnouncementId: onChainResult.onChainAnnouncementId,
      contentHash,
      transactionHash: onChainResult.transactionHash,
      announcement
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

export async function getAnnouncements(req, res) {
  try {
    const announcements = await readJson(ANNOUNCEMENTS_FILE);
    const { walletAddress, group } = req.query;

    if (typeof walletAddress === "string" && walletAddress.trim() !== "") {
      const userGroup = await getUserGroup(walletAddress.trim());

      return res.json({
        success: true,
        group: userGroup,
        announcements: announcements.filter((announcement) => {
          return isRelevantForGroup(announcement, userGroup);
        })
      });
    }

    if (typeof group === "string" && group.trim() !== "") {
      const requestedGroup = group.trim();

      return res.json({
        success: true,
        group: requestedGroup,
        announcements: announcements.filter((announcement) => {
          return isRelevantForGroup(announcement, requestedGroup);
        })
      });
    }

    return res.json({
      success: true,
      announcements
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

export async function getAnnouncementById(req, res) {
  try {
    const localId = Number(req.params.id);
    const announcements = await readJson(ANNOUNCEMENTS_FILE);
    const announcement = announcements.find((item) => Number(item.id) === localId);

    if (announcement === undefined) {
      return res.status(404).json({
        success: false,
        error: "Announcement not found"
      });
    }

    return res.json({
      success: true,
      announcement
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

export async function verifyAnnouncement(req, res) {
  try {
    const localId = Number(req.params.id);
    const announcements = await readJson(ANNOUNCEMENTS_FILE);
    const announcement = announcements.find((item) => Number(item.id) === localId);

    if (announcement === undefined) {
      return res.status(404).json({
        success: false,
        error: "Announcement not found"
      });
    }

    if (announcement.onChainAnnouncementId === null || announcement.onChainAnnouncementId === undefined) {
      return res.status(400).json({
        success: false,
        error: "Announcement does not have an on-chain id"
      });
    }

    const recalculatedHash = hashText(announcement.content);
    const localHashMatches = recalculatedHash === announcement.contentHash;
    const onChainHashMatches = await verifyAnnouncementOnChain(
      announcement.onChainAnnouncementId,
      recalculatedHash
    );
    const verified = localHashMatches && onChainHashMatches;

    return res.json({
      success: true,
      localHashMatches,
      onChainHashMatches,
      contentHash: announcement.contentHash,
      recalculatedHash,
      verified
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}
