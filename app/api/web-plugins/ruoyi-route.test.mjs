import assert from "node:assert/strict";
import test from "node:test";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, { tsconfigPaths: true });
const { GET } = await jiti.import("./route.ts");
const { ruoyiWorkspaceFor } = await jiti.import("@/lib/ruoyi-identity.ts");

test("插件接口限制会话和工作区归属", async (t) => {
  const previousBaseUrl = process.env.RUOYI_API_BASE_URL;
  const previousSessions = globalThis.__piSessions;
  process.env.RUOYI_API_BASE_URL = "http://ruoyi.test";
  globalThis.__piSessions = new Map([
    ["own", { isAlive: () => true, cwd: ruoyiWorkspaceFor("1"), ui: { getWebCards: () => new Map() } }],
    ["other", { isAlive: () => true, cwd: ruoyiWorkspaceFor("2") }],
  ]);
  t.after(() => {
    if (previousBaseUrl === undefined) delete process.env.RUOYI_API_BASE_URL;
    else process.env.RUOYI_API_BASE_URL = previousBaseUrl;
    globalThis.__piSessions = previousSessions;
  });
  t.mock.method(globalThis, "fetch", async () => Response.json({ code: 200, data: {
    userId: 1, policy: { chatEnabled: true, toolNames: ["read"] },
  } }));
  const request = (query) => new Request(`http://localhost/api/web-plugins?${query}`, {
    headers: { "X-RuoYi-Authorization": "token" },
  });
  assert.equal((await GET(request(`cwd=${encodeURIComponent(ruoyiWorkspaceFor("1"))}`))).status, 200);
  assert.equal((await GET(request(`cwd=${encodeURIComponent(ruoyiWorkspaceFor("2"))}`))).status, 404);
  assert.equal((await GET(request("session=other"))).status, 404);
  assert.equal((await GET(request(`session=own&cwd=${encodeURIComponent(ruoyiWorkspaceFor("2"))}`))).status, 404);
});
