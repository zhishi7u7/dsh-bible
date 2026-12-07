import { execFileSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(here, "..", "dsh-bible");
// 目标 profile 可用 DSH_PROFILE_DIR 覆盖，默认桌面版。
const PROFILE_DIR = process.env.DSH_PROFILE_DIR ?? path.join(os.homedir(), ".dsh", "profiles", "desktop");
const DEST = path.join(PROFILE_DIR, "node_modules", "dsh-bible");

execFileSync("rsync", ["-a", "--delete", SRC + "/", DEST + "/"], { stdio: "inherit" });
console.log("synced:", SRC, "->", DEST);
