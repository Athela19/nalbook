import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

function storageRoot() {
  return path.resolve(/* turbopackIgnore: true */ process.env.STORAGE_DIR ?? "./storage");
}

function resolveStoredPath(storageKey: string) {
  const root = storageRoot();
  const target = path.resolve(root, ...storageKey.split("/"));

  if (target !== root && !target.startsWith(`${root}${path.sep}`)) {
    throw new Error("Kunci penyimpanan tidak valid.");
  }

  return target;
}

export function buildImportStorageKey(organizationId: string, jobId: string, fileName: string) {
  const extension = path.extname(fileName).toLowerCase();
  return path.posix.join("imports", organizationId, `${jobId}${extension}`);
}

export async function saveImportFile(storageKey: string, buffer: Buffer) {
  const target = resolveStoredPath(storageKey);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, buffer, { flag: "wx" });
}

export function readImportFile(storageKey: string) {
  return readFile(resolveStoredPath(storageKey));
}

export async function removeImportFile(storageKey: string) {
  try {
    await unlink(resolveStoredPath(storageKey));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

export function createImportJobId() {
  return randomUUID();
}
