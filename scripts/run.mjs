// Runs `forkast replay` and publishes its outputs. The job result is applied by
// a later step, so the report is uploaded and commented even when rules fail.
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { replayArgs, reportOutputs, setOutputs } from "./lib.mjs";

function main() {
  const bin = process.env.FORKAST_BIN;
  if (!bin) throw new Error("FORKAST_BIN is not set");
  const dir = join(process.env.RUNNER_TEMP ?? ".", "forkast-report");
  mkdirSync(dir, { recursive: true });
  const out = { json: join(dir, "report.json"), markdown: join(dir, "report.md") };
  // A report left by an earlier step must not be published as this one's.
  rmSync(out.json, { force: true });
  rmSync(out.markdown, { force: true });

  const run = spawnSync(bin, replayArgs(process.env, out), { stdio: "inherit" });
  if (run.error) throw run.error;
  const outputs = { "exit-code": String(run.status ?? 2) };
  if (existsSync(out.json) && existsSync(out.markdown)) {
    Object.assign(outputs, reportOutputs(JSON.parse(readFileSync(out.json, "utf8"))), {
      "report-path": out.json,
      "markdown-path": out.markdown,
    });
    if (process.env.GITHUB_STEP_SUMMARY) {
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, readFileSync(out.markdown));
    }
  }
  setOutputs(outputs);
}

try {
  main();
} catch (error) {
  console.log(`::error::${error.message}`);
  process.exitCode = 2;
}
