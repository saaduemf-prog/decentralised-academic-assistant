import { createWalletClient, getContract, http, parseEventLogs } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hardhat } from "viem/chains";

import { contractsConfig, publicClient } from "../config/blockchain.js";
import { env } from "../config/env.js";

function getContractConfig(contractName) {
  const contractConfig = contractsConfig.contracts?.[contractName];

  if (contractConfig?.address === undefined || contractConfig?.abi === undefined) {
    throw new Error(`${contractName} config not found. Run npm run deploy first.`);
  }

  return contractConfig;
}

function normalizePrivateKey(privateKey) {
  if (!privateKey) {
    return "";
  }

  return privateKey.startsWith("0x") ? privateKey : `0x${privateKey}`;
}

function createSigner(privateKey) {
  const normalizedPrivateKey = normalizePrivateKey(privateKey);

  if (!normalizedPrivateKey) {
    return null;
  }

  const signerAccount = privateKeyToAccount(normalizedPrivateKey);
  const signerWalletClient = createWalletClient({
    account: signerAccount,
    chain: hardhat,
    transport: http(env.RPC_URL)
  });

  return {
    account: signerAccount,
    walletClient: signerWalletClient
  };
}

export function getReadOnlyContract(contractName) {
  const contractConfig = getContractConfig(contractName);

  return getContract({
    address: contractConfig.address,
    abi: contractConfig.abi,
    client: publicClient
  });
}

export function getWritableContract(contractName, privateKey) {
  const contractConfig = getContractConfig(contractName);
  const signer = createSigner(privateKey);

  if (signer === null) {
    throw new Error("No private key configured for blockchain write transaction.");
  }

  return {
    account: signer.account,
    contract: getContract({
      address: contractConfig.address,
      abi: contractConfig.abi,
      client: {
        public: publicClient,
        wallet: signer.walletClient
      }
    })
  };
}

export async function isProfessor(address) {
  const roleManager = getReadOnlyContract("RoleManager");
  return roleManager.read.isProfessor([address]);
}

export async function isStudent(address) {
  const roleManager = getReadOnlyContract("RoleManager");
  return roleManager.read.isStudent([address]);
}

export async function getUserGroup(address) {
  const roleManager = getReadOnlyContract("RoleManager");
  return roleManager.read.getUserGroup([address]);
}

export async function publishAnnouncementOnChain({
  contentHash,
  category,
  targetGroup,
  expectedPublisherAddress
}) {
  const publisherPrivateKey = env.PROFESSOR_PRIVATE_KEY || env.ADMIN_PRIVATE_KEY;
  const { account, contract } = getWritableContract("AnnouncementLog", publisherPrivateKey);

  if (
    expectedPublisherAddress !== undefined &&
    account.address.toLowerCase() !== expectedPublisherAddress.toLowerCase()
  ) {
    throw new Error("Configured backend professor private key does not match publisherAddress.");
  }

  if (!(await isProfessor(account.address))) {
    throw new Error("Configured backend publisher account is not a professor on-chain.");
  }

  const transactionHash = await contract.write.publishAnnouncement([
    contentHash,
    category,
    targetGroup
  ]);
  const receipt = await publicClient.waitForTransactionReceipt({ hash: transactionHash });
  const logs = parseEventLogs({
    abi: contract.abi,
    logs: receipt.logs,
    eventName: "AnnouncementPublished"
  });
  const onChainAnnouncementId = logs[0]?.args?.id;

  return {
    signerAddress: account.address,
    transactionHash,
    onChainAnnouncementId: onChainAnnouncementId === undefined
      ? null
      : Number(onChainAnnouncementId)
  };
}

export async function verifyAnnouncementOnChain(announcementId, contentHash) {
  const announcementLog = getReadOnlyContract("AnnouncementLog");
  return announcementLog.read.verifyAnnouncement([BigInt(announcementId), contentHash]);
}

export async function registerDocumentOnChain({
  fileHash,
  fileName,
  targetGroup,
  expectedUploaderAddress
}) {
  const uploaderPrivateKey = env.PROFESSOR_PRIVATE_KEY || env.ADMIN_PRIVATE_KEY;
  const { account, contract } = getWritableContract("DocumentRegistry", uploaderPrivateKey);

  if (
    expectedUploaderAddress !== undefined &&
    account.address.toLowerCase() !== expectedUploaderAddress.toLowerCase()
  ) {
    throw new Error("Configured backend professor private key does not match uploaderAddress.");
  }

  if (!(await isProfessor(account.address))) {
    throw new Error("Configured backend uploader account is not a professor on-chain.");
  }

  const transactionHash = await contract.write.registerDocument([
    fileHash,
    fileName,
    targetGroup
  ]);
  const receipt = await publicClient.waitForTransactionReceipt({ hash: transactionHash });
  const logs = parseEventLogs({
    abi: contract.abi,
    logs: receipt.logs,
    eventName: "DocumentRegistered"
  });
  const onChainDocumentId = logs[0]?.args?.id;

  return {
    signerAddress: account.address,
    transactionHash,
    onChainDocumentId: onChainDocumentId === undefined
      ? null
      : Number(onChainDocumentId)
  };
}

export async function verifyDocumentOnChain(fileHash) {
  const documentRegistry = getReadOnlyContract("DocumentRegistry");
  return documentRegistry.read.verifyDocument([fileHash]);
}

function getDemoStudentPrivateKey(studentAddress) {
  const normalizedAddress = studentAddress.toLowerCase();
  const demoStudentPrivateKeys = {
    "0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc": env.STUDENT_MF1_PRIVATE_KEY,
    "0x90f79bf6eb2c4f870365e785982e1f101e93b906": env.STUDENT_MF2_PRIVATE_KEY
  };

  return demoStudentPrivateKeys[normalizedAddress] || "";
}

function formatTimestamp(timestamp) {
  if (timestamp === 0n || timestamp === null || timestamp === undefined) {
    return {
      timestamp: null,
      timestampIso: null
    };
  }

  const timestampNumber = Number(timestamp);

  return {
    timestamp: timestampNumber,
    timestampIso: new Date(timestampNumber * 1000).toISOString()
  };
}

export async function hasAcknowledgedOnChain(announcementId, studentAddress) {
  const acknowledgmentLog = getReadOnlyContract("AcknowledgmentLog");
  return acknowledgmentLog.read.hasAcknowledged([BigInt(announcementId), studentAddress]);
}

export async function getAcknowledgmentTimestampOnChain(announcementId, studentAddress) {
  const acknowledged = await hasAcknowledgedOnChain(announcementId, studentAddress);

  if (!acknowledged) {
    return formatTimestamp(null);
  }

  const acknowledgmentLog = getReadOnlyContract("AcknowledgmentLog");
  const timestamp = await acknowledgmentLog.read.getAcknowledgmentTimestamp([
    BigInt(announcementId),
    studentAddress
  ]);

  return formatTimestamp(timestamp);
}

export async function acknowledgeAnnouncementOnChain({ announcementId, studentAddress }) {
  const studentPrivateKey = getDemoStudentPrivateKey(studentAddress);
  const { account, contract } = getWritableContract("AcknowledgmentLog", studentPrivateKey);

  if (account.address.toLowerCase() !== studentAddress.toLowerCase()) {
    throw new Error("Configured backend student private key does not match studentAddress.");
  }

  if (!(await isStudent(account.address))) {
    throw new Error("Configured backend acknowledgment account is not a student on-chain.");
  }

  const transactionHash = await contract.write.acknowledge([BigInt(announcementId)]);
  const receipt = await publicClient.waitForTransactionReceipt({ hash: transactionHash });
  const logs = parseEventLogs({
    abi: contract.abi,
    logs: receipt.logs,
    eventName: "Acknowledged"
  });
  const eventTimestamp = logs[0]?.args?.timestamp;

  return {
    signerAddress: account.address,
    transactionHash,
    ...formatTimestamp(eventTimestamp)
  };
}
