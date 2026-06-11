import { readFileSync } from "node:fs";

import { createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hardhat } from "viem/chains";

import { env } from "./env.js";

export const publicClient = createPublicClient({
  chain: hardhat,
  transport: http(env.RPC_URL)
});

export const account = env.ADMIN_PRIVATE_KEY
  ? privateKeyToAccount(env.ADMIN_PRIVATE_KEY)
  : null;

export const walletClient = account
  ? createWalletClient({
      account,
      chain: hardhat,
      transport: http(env.RPC_URL)
    })
  : null;

export const contractsConfig = JSON.parse(
  readFileSync(env.CONTRACTS_CONFIG_PATH, "utf8")
);
