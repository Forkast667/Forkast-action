// Resolves the forkast binary: a given path, or a checksum-verified release.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { assetName, setOutputs } from "./lib.mjs";

const REPOSITORY = "Forkast667/Forkast-cli";

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`download failed (HTTP ${response.status}): ${url}`);
  return Buffer.from(await response.arrayBuffer());
}

async function main() {
  const given = (process.env.FORKAST_CLI_PATH ?? "").trim();
  if (given) {
    const bin = resolve(given);
    if (!existsSync(bin)) throw new Error(`cli-path does not exist: ${given}`);
    return bin;
  }
  const version = (process.env.FORKAST_VERSION ?? "").trim();
  if (!/^v\d+\.\d+\.\d+$/.test(version)) {
    throw new Error(`version must look like v0.1.0, got "${version}"`);
  }
  const asset = assetName(process.platform, process.arch);
  const base = `https://github.com/${REPOSITORY}/releases/download/${version}/${asset}`;
  const [archive, checksum] = await Promise.all([download(base), download(`${base}.sha256`)]);
  const expected = checksum.toString().trim().split(/\s+/)[0];
  const actual = createHash("sha256").update(archive).digest("hex");
  if (actual !== expected) throw new Error(`checksum mismatch for ${asset}`);

  const dir = join(process.env.RUNNER_TEMP ?? ".", `forkast-${version}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, asset), archive);
  const tar = spawnSync("tar", ["-xzf", asset], { cwd: dir, stdio: "inherit" });
  if (tar.status !== 0) throw new Error("could not extract the release archive");
  return join(dir, process.platform === "win32" ? "forkast.exe" : "forkast");
}

try {
  setOutputs({ bin: await main() });
} catch (error) {
  console.log(`::error::${error.message}`);
  process.exitCode = 2;
}
