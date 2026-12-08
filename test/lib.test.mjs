import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { assetName, ledgerArgs, replayArgs, reportOutputs, setOutputs } from "../scripts/lib.mjs";

const CONTRACT = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";
const OUT = { json: "r.json", markdown: "r.md" };

test("maps runners to release assets", () => {
  assert.equal(assetName("linux", "x64"), "forkast-x86_64-unknown-linux-gnu.tar.gz");
  assert.equal(assetName("darwin", "arm64"), "forkast-aarch64-apple-darwin.tar.gz");
  assert.throws(() => assetName("linux", "ia32"), /cli-path/);
});

test("parses the ledgers input", () => {
  assert.deepEqual(ledgerArgs("last-10000"), ["--last", "10000"]);
  assert.deepEqual(ledgerArgs(" 5-9 "), ["--from", "5", "--to", "9"]);
  for (const bad of ["", "last-0", "9-5", "0-5", "latest"]) {
    assert.throws(() => ledgerArgs(bad), /ledgers/, bad);
  }
});

test("builds rpc replay arguments without putting the URL on the command line", () => {
  const args = replayArgs(
    {
      INPUT_CONTRACTS: `${CONTRACT},\n ${CONTRACT}`,
      INPUT_LEDGERS: "last-5",
      INPUT_TARGET: "next",
      INPUT_FAIL_ON: "fee:+25%,new-failure",
      STELLAR_RPC_URL: "https://rpc.example/key",
    },
    OUT,
  );
  assert.deepEqual(args, [
    "replay",
    `--contract=${CONTRACT},${CONTRACT}`,
    "--source=rpc",
    "--last",
    "5",
    "--target=next",
    "--fail-on=fee:+25%,new-failure",
    "--out=r.json",
    "--markdown-out=r.md",
  ]);
  assert.ok(!args.join(" ").includes("rpc.example"));
});

test("rejects bad inputs", () => {
  assert.throws(() => replayArgs({ INPUT_CONTRACTS: "" }, OUT), /empty/);
  assert.throws(() => replayArgs({ INPUT_CONTRACTS: "--out=x" }, OUT), /contract ID/);
  assert.throws(() => replayArgs({ INPUT_CONTRACTS: CONTRACT }, OUT), /rpc-url/);
  assert.throws(
    () => replayArgs({ INPUT_CONTRACTS: CONTRACT, INPUT_SOURCE: "file" }, OUT),
    /file input/,
  );
});

test("derives outputs from a report", () => {
  const report = {
    format: "forkast-report/1",
    summary: { changed: 3, new_failures: 1, replayed: 9, max_fee_delta_percent: 12.345 },
  };
  assert.deepEqual(reportOutputs(report), {
    changed: "3",
    failures: "1",
    replayed: "9",
    "max-fee-delta": "12.35",
  });
  report.summary.max_fee_delta_percent = null;
  assert.equal(reportOutputs(report)["max-fee-delta"], "");
  assert.throws(() => reportOutputs({ format: "other" }), /unsupported/);
});

test("writes step outputs and refuses multi-line values", () => {
  const file = join(mkdtempSync(join(tmpdir(), "forkast-")), "output");
  setOutputs({ a: "1", b: "2" }, file);
  assert.equal(readFileSync(file, "utf8"), "a=1\nb=2\n");
  assert.throws(() => setOutputs({ a: "1\nb=2" }, file), /single line/);
});
