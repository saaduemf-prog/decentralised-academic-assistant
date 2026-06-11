import { readFile } from "node:fs/promises";
import path from "node:path";

import { network } from "hardhat";

const CONTRACT_CONFIG_PATH = path.join(process.cwd(), "shared", "contracts.json");

async function waitForTx(publicClient, txHash) {
  await publicClient.waitForTransactionReceipt({ hash: txHash });
}

function getRoleManagerAddress(contractConfig) {
  const address = contractConfig.contracts?.RoleManager?.address;

  if (address === undefined) {
    throw new Error("RoleManager address not found. Run npm run deploy first.");
  }

  return address;
}

async function main() {
  const rawConfig = await readFile(CONTRACT_CONFIG_PATH, "utf8");
  const contractConfig = JSON.parse(rawConfig);
  const roleManagerAddress = getRoleManagerAddress(contractConfig);

  const connection = await network.create();

  try {
    const { viem } = connection;
    const [admin, professor, studentMF1, studentMF2, outsider] = await viem.getWalletClients();
    const publicClient = await viem.getPublicClient();
    const roleManager = await viem.getContractAt("RoleManager", roleManagerAddress, {
      client: { wallet: admin }
    });

    console.log(`Seeding roles on ${connection.networkName}`);
    console.log(`Admin/deployer: ${admin.account.address}`);
    console.log(`Professor: ${professor.account.address}`);
    console.log(`Student MF1: ${studentMF1.account.address}`);
    console.log(`Student MF2: ${studentMF2.account.address}`);
    console.log(`Outsider: ${outsider.account.address}`);

    await waitForTx(publicClient, await roleManager.write.assignProfessor([professor.account.address]));
    console.log("Assigned PROFESSOR_ROLE to account[1]");

    await waitForTx(publicClient, await roleManager.write.assignStudent([studentMF1.account.address]));
    console.log("Assigned STUDENT_ROLE to account[2]");

    await waitForTx(publicClient, await roleManager.write.assignStudent([studentMF2.account.address]));
    console.log("Assigned STUDENT_ROLE to account[3]");

    await waitForTx(publicClient, await roleManager.write.assignGroup([studentMF1.account.address, "MF1"]));
    console.log('Assigned group "MF1" to account[2]');

    await waitForTx(publicClient, await roleManager.write.assignGroup([studentMF2.account.address, "MF2"]));
    console.log('Assigned group "MF2" to account[3]');

    await waitForTx(publicClient, await roleManager.write.assignGroup([admin.account.address, "ADMIN"]));
    console.log('Assigned group "ADMIN" to account[0]');

    console.log("Demo roles and groups seeded successfully.");
  } finally {
    await connection.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
