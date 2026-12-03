import fs from "node:fs/promises";
import path from "node:path";
import { constants } from "node:fs";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { loadConfig } from "../src/config.mjs";
import { openStore } from "../src/store.mjs";
import { openMediaStorage } from "../src/media.mjs";
import { makeInitialState } from "../src/seed.mjs";

const { values } = parseArgs({ options: {
  backup: { type: "string" },
  "reuse-s3-uploads": { type: "boolean" },
} });
if (!values.backup) throw new Error("Use npm run restore -- --backup /path/to/backup-directory.");
const config = loadConfig();
const backupDir = path.resolve(values.backup);
const { exportVersion, state } = JSON.parse(await fs.readFile(path.join(backupDir, "state.json"), "utf8"));
if (exportVersion !== 1 || state?.version !== 1 || !Array.isArray(state.users) || !Array.isArray(state.media)) {
  throw new Error("Use a version 1 Makanlah backup directory created with npm run backup.");
}
// Existing account password hashes are preserved. Old session tokens are not imported.
state.sessions = [];
const emptyState = makeInitialState(false);
const requireEmpty = current => {
  if (!isDeepStrictEqual(current, emptyState)) throw new Error("Destination is not empty. Restore refuses to overwrite existing records.");
};

async function restoreUploads() {
  for (const file of state.media) {
    if (!/^[a-f0-9-]+\.[a-z0-9]+$/i.test(file.key)) throw new Error("Unexpected media filename in backup.");
  }
  if (config.mediaDriver === "s3") {
    if (state.media.length && !values["reuse-s3-uploads"]) throw new Error("Use --reuse-s3-uploads only if the configured bucket already contains all the backup's uploads.");
    const uploads = await openMediaStorage(config);
    for (const file of state.media) {
      const size = await uploads.size(file.key);
      if (size === undefined || (file.size !== undefined && size !== file.size)) throw new Error("An S3 upload does not match the backup.");
    }
    return;
  }
  if (config.mediaDriver !== "local") throw new Error("Set MEDIA_DRIVER to local or s3.");
  const directory = path.join(config.dataDir, "uploads");
  await fs.mkdir(directory, { recursive: true });
  for (const file of state.media) {
    const from = path.join(backupDir, "uploads", file.key);
    const to = path.join(directory, file.key);
    if (file.size !== undefined && (await fs.stat(from)).size !== file.size) throw new Error("A backup upload has the wrong file size.");
    try { await fs.copyFile(from, to, constants.COPYFILE_EXCL); }
    catch (error) {
      if (error.code !== "EEXIST") throw error;
      const [source, destination] = await Promise.all([fs.readFile(from), fs.readFile(to)]);
      if (!source.equals(destination)) throw new Error("A destination upload differs. Restore refuses to overwrite it.");
    }
  }
}

const target = await openStore(config, emptyState);
try {
  requireEmpty(await target.read());
  await restoreUploads();
  await target.transact(current => {
    requireEmpty(current);
    for (const key of Object.keys(current)) delete current[key];
    Object.assign(current, state);
  });
  if (!isDeepStrictEqual(await target.read(), state)) throw new Error("Database verification failed.");
  console.log(`Restored and verified ${state.users.length} accounts and ${state.media.length} uploads in ${config.databaseDriver}. Users must sign in again.`);
} finally { await target.close(); }
