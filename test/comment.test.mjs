import assert from "node:assert/strict";
import { test } from "node:test";
import { commentBody, marker, upsertComment } from "../scripts/comment.mjs";

function github(existing, status = 200) {
  const calls = [];
  const request = async (url, init) => {
    calls.push({ url, method: init.method, body: init.body && JSON.parse(init.body) });
    const page = Number(new URL(url).searchParams.get("page") ?? 1);
    const data = init.method === "GET" ? existing.slice((page - 1) * 100, page * 100) : {};
    return { ok: status < 400, status, json: async () => data };
  };
  return { calls, request };
}

const args = {
  api: "https://api.example",
  repository: "o/r",
  issue: 7,
  token: "test-token",
  id: "default",
  markdown: "## Report",
};

test("creates a comment when none carries the marker", async () => {
  const { calls, request } = github([{ id: 1, body: "hello", user: { type: "User" } }]);
  assert.equal(await upsertComment({ ...args, request }), "created");
  assert.equal(calls.at(-1).method, "POST");
  assert.ok(calls.at(-1).body.body.startsWith(marker("default")));
});

test("updates the bot comment, even on a later page", async () => {
  const filler = Array.from({ length: 100 }, (_, i) => ({ id: i, body: "x", user: {} }));
  const mine = { id: 500, body: `${marker("default")}\nold`, user: { type: "Bot" } };
  const { calls, request } = github([...filler, mine]);
  assert.equal(await upsertComment({ ...args, request }), "updated");
  assert.equal(calls.at(-1).method, "PATCH");
  assert.ok(calls.at(-1).url.endsWith("/issues/comments/500"));
});

test("does not take over a user comment that quotes the marker", async () => {
  const quoted = { id: 2, body: `${marker("default")}\nmine`, user: { type: "User" } };
  const { request } = github([quoted]);
  assert.equal(await upsertComment({ ...args, request }), "created");
});

test("surfaces the HTTP status on failure", async () => {
  const { request } = github([], 403);
  await assert.rejects(upsertComment({ ...args, request }), { status: 403 });
});

test("keeps the body within the GitHub limit", () => {
  const body = commentBody("a b", "y".repeat(70000));
  assert.equal(body.length, 65536);
  assert.ok(body.startsWith("<!-- forkast-report:a_b -->"));
  assert.match(body, /truncated/);
});
