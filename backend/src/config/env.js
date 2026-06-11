import path from "node:path";
import { fileURLToPath } from "node:url";

import dotenv from "dotenv";

const currentFile = fileURLToPath(import.meta.url);
const currentDir = path.dirname(currentFile);
const backendRoot = path.resolve(currentDir, "../..");
const backendEnvPath = path.join(backendRoot, ".env");

dotenv.config({ path: backendEnvPath });

const defaultContractsConfigPath = path.resolve(backendRoot, "../shared/contracts.json");

export const env = {
  PORT: Number(process.env.PORT || 3000),
  RPC_URL: process.env.RPC_URL || "http://127.0.0.1:8545",
  ADMIN_PRIVATE_KEY: process.env.ADMIN_PRIVATE_KEY || "",
  PROFESSOR_PRIVATE_KEY: process.env.PROFESSOR_PRIVATE_KEY || "",
  STUDENT_MF1_PRIVATE_KEY: process.env.STUDENT_MF1_PRIVATE_KEY || "",
  STUDENT_MF2_PRIVATE_KEY: process.env.STUDENT_MF2_PRIVATE_KEY || "",
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN || "",
  BACKEND_API_URL: process.env.BACKEND_API_URL || `http://localhost:${process.env.PORT || 3000}/api`,
  CONTRACTS_CONFIG_PATH: process.env.CONTRACTS_CONFIG_PATH
    ? path.resolve(backendRoot, process.env.CONTRACTS_CONFIG_PATH)
    : defaultContractsConfigPath
};
