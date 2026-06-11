import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { artifacts, network } from "hardhat";

const CONTRACT_CONFIG_PATH = path.join(process.cwd(), "shared", "contracts.json");

async function getAbi(contractName) {
  const artifact = await artifacts.readArtifact(contractName);
  return artifact.abi;
}

async function main() {
  const connection = await network.create();

  try {
    const { viem } = connection;
    const [deployer] = await viem.getWalletClients();
    const publicClient = await viem.getPublicClient();
    const chainId = await publicClient.getChainId();

    console.log(`Deploying contracts to ${connection.networkName} (${chainId})`);
    console.log(`Deployer: ${deployer.account.address}`);

    const roleManager = await viem.deployContract("RoleManager", [], {
      client: { wallet: deployer }
    });
    console.log(`RoleManager deployed at: ${roleManager.address}`);

    const announcementLog = await viem.deployContract("AnnouncementLog", [roleManager.address], {
      client: { wallet: deployer }
    });
    console.log(`AnnouncementLog deployed at: ${announcementLog.address}`);

    const documentRegistry = await viem.deployContract("DocumentRegistry", [roleManager.address], {
      client: { wallet: deployer }
    });
    console.log(`DocumentRegistry deployed at: ${documentRegistry.address}`);

    const acknowledgmentLog = await viem.deployContract("AcknowledgmentLog", [roleManager.address], {
      client: { wallet: deployer }
    });
    console.log(`AcknowledgmentLog deployed at: ${acknowledgmentLog.address}`);

    const contractConfig = {
      network: connection.networkName,
      chainId,
      contracts: {
        RoleManager: {
          address: roleManager.address,
          abi: await getAbi("RoleManager")
        },
        AnnouncementLog: {
          address: announcementLog.address,
          abi: await getAbi("AnnouncementLog")
        },
        DocumentRegistry: {
          address: documentRegistry.address,
          abi: await getAbi("DocumentRegistry")
        },
        AcknowledgmentLog: {
          address: acknowledgmentLog.address,
          abi: await getAbi("AcknowledgmentLog")
        }
      }
    };

    await mkdir(path.dirname(CONTRACT_CONFIG_PATH), { recursive: true });
    await writeFile(CONTRACT_CONFIG_PATH, `${JSON.stringify(contractConfig, null, 2)}\n`);

    console.log(`Contract config saved to: ${CONTRACT_CONFIG_PATH}`);
  } finally {
    await connection.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
