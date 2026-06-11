import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export async function readJson(filePath) {
  const rawData = await readFile(filePath, "utf8");
  return JSON.parse(rawData);
}

export async function writeJson(filePath, data) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(data, null, 2)}\n`);
}

export async function appendToJsonArray(filePath, item) {
  const data = await readJson(filePath);

  if (!Array.isArray(data)) {
    throw new Error(`Expected JSON array in ${filePath}`);
  }

  data.push(item);
  await writeJson(filePath, data);

  return item;
}
