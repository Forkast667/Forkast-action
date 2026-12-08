import { appendFileSync } from "node:fs";

/** Release asset of the CLI for a runner. */
export function assetName(platform, arch) {
  const targets = {
    "linux-x64": "x86_64-unknown-linux-gnu",
    "darwin-x64": "x86_64-apple-darwin",
    "darwin-arm64": "aarch64-apple-darwin",
    "win32-x64": "x86_64-pc-windows-msvc",
  };
  const target = targets[`${platform}-${arch}`];
  if (!target) throw new Error(`no forkast release for ${platform}-${arch}; set cli-path`);
  return `forkast-${target}.tar.gz`;
}

/** Parses "last-N" or "FIRST-LAST" into CLI arguments. */
export function ledgerArgs(text) {
  const value = text.trim();
  const last = /^last-([1-9]\d*)$/.exec(value);
  if (last) return ["--last", last[1]];
  const range = /^(\d+)-(\d+)$/.exec(value);
  if (range && Number(range[1]) > 0 && Number(range[1]) <= Number(range[2])) {
    return ["--from", range[1], "--to", range[2]];
  }
  throw new Error(`ledgers must be "last-N" or "FIRST-LAST", got "${value}"`);
}

/**
 * Builds the `forkast replay` arguments from the action inputs. Values are
 * joined to their flag so that none of them can be read as another flag.
 * @param {Record<string, string | undefined>} env
 * @param {{json: string, markdown: string}} out
 */
export function replayArgs(env, out) {
  const get = (name) => (env[`INPUT_${name}`] ?? "").trim();
  const contracts = get("CONTRACTS")
    .split(/[\s,]+/)
    .filter(Boolean);
  if (contracts.length === 0) throw new Error("the contracts input is empty");
  const bad = contracts.find((c) => !/^C[A-Z2-7]{55}$/.test(c));
  if (bad) throw new Error(`not a contract ID: "${bad}"`);

  const source = get("SOURCE") || "rpc";
  const args = ["replay", `--contract=${contracts.join(",")}`, `--source=${source}`];
  if (source === "file") {
    if (!get("FILE")) throw new Error('source "file" needs the file input');
    args.push(`--file=${get("FILE")}`);
  } else if (source === "rpc") {
    if (!(env.STELLAR_RPC_URL ?? "").trim()) throw new Error("the rpc-url input is empty");
    args.push(...ledgerArgs(get("LEDGERS")));
  } else {
    throw new Error(`source must be "rpc" or "file", got "${source}"`);
  }
  const optional = {
    "--target": get("TARGET"),
    "--settings-override": get("SETTINGS_OVERRIDE"),
    "--fail-on": get("FAIL_ON"),
    "--max-txs": get("MAX_TXS"),
  };
  for (const [flag, value] of Object.entries(optional)) {
    if (value) args.push(`${flag}=${value}`);
  }
  args.push(`--out=${out.json}`, `--markdown-out=${out.markdown}`);
  return args;
}

/** Step outputs derived from a JSON report. */
export function reportOutputs(report) {
  if (report?.format !== "forkast-report/1") {
    throw new Error(`unsupported report format: ${report?.format}`);
  }
  const { summary } = report;
  const delta = summary.max_fee_delta_percent;
  return {
    changed: String(summary.changed),
    failures: String(summary.new_failures),
    replayed: String(summary.replayed),
    "max-fee-delta": typeof delta === "number" ? delta.toFixed(2) : "",
  };
}

/** Appends single-line step outputs to $GITHUB_OUTPUT. */
export function setOutputs(outputs, file = process.env.GITHUB_OUTPUT) {
  const lines = Object.entries(outputs).map(([name, value]) => {
    if (/[\r\n]/.test(value)) throw new Error(`output ${name} must be a single line`);
    return `${name}=${value}\n`;
  });
  if (file) appendFileSync(file, lines.join(""));
}
