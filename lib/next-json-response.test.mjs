import assert from "node:assert/strict";
import test from "node:test";

test("大 JSON 经 Next.js 发送后仍可由浏览器解析", async (t) => {
  const { createServer } = await import("node:http");
  const { NodeNextResponse } = await import("next/dist/server/base-http/node.js");
  const { sendResponse } = await import("next/dist/server/send-response.js");
  const value = "会话内容".repeat(500);
  const server = createServer((req, res) => {
    void sendResponse(req, new NodeNextResponse(res), Response.json({ value }));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const response = await fetch(`http://127.0.0.1:${server.address().port}/test`);
  assert.deepEqual(await response.json(), { value });
});
