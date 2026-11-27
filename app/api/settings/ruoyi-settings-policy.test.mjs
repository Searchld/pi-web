import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const routes = [
  ["general", "app/api/tools/settings/route.ts"],
  ["general", "app/api/http-proxy/route.ts"],
  ["general", "app/api/queue-modes/route.ts"],
  ["general", "app/api/notices/route.ts"],
  ["general", "app/api/ruoyi-system-prompt/route.ts"],
  ["models", "app/api/models-config/route.ts"],
  ["models", "app/api/models-config/catalog/route.ts"],
  ["models", "app/api/models-config/discover/route.ts"],
  ["models", "app/api/models-config/test/route.ts"],
  ["models", "app/api/models/enabled/route.ts"],
  ["models", "app/api/models/default/route.ts"],
  ["models", "app/api/models/refresh/route.ts"],
  ["models", "app/api/auth/providers/route.ts"],
  ["models", "app/api/auth/login/[provider]/route.ts"],
  ["models", "app/api/auth/logout/[provider]/route.ts"],
  ["models", "app/api/auth/api-key/[provider]/route.ts"],
  ["skills", "app/api/skills/route.ts"],
  ["skills", "app/api/skills/install/route.ts"],
  ["skills", "app/api/skills/search/route.ts"],
  ["skills", "app/api/skills/check/route.ts"],
  ["skills", "app/api/skills/update/route.ts"],
  ["agents", "app/api/subagents/settings/route.ts"],
  ["agents", "app/api/subagents/profiles/route.ts"],
  ["plugins", "app/api/plugins/route.ts"],
  ["plugins", "app/api/plugins/check/route.ts"],
  ["mcp", "app/api/mcp/route.ts"],
  ["mcp", "app/api/mcp/test/route.ts"],
  ["mcp", "app/api/mcp/sign-in/route.ts"],
  ["mcp", "app/api/mcp/sign-in/[flowId]/route.ts"],
];

test("RuoYi 设置权限同时保护页签背后的 API", async () => {
  for (const [section, route] of routes) {
    const source = await readFile(route, "utf8");
    assert.match(source, new RegExp(`requireRuoyi(?:SharedSettingsWriteAccess|SettingsAccess)\\(req, "${section}"\\)`), route);
  }
});

test("RuoYi shared resource writes require an administrator and use global scope", async () => {
  const skills = await readFile("app/api/skills/install/route.ts", "utf8");
  const plugins = await readFile("app/api/plugins/route.ts", "utf8");
  const agents = await readFile("app/api/subagents/profiles/route.ts", "utf8");
  assert.match(skills, /requireRuoyiSharedSettingsWriteAccess/);
  assert.match(skills, /isRuoyiIntegrationEnabled\(\) \|\| scope !== "project"/);
  assert.match(plugins, /isRuoyiIntegrationEnabled\(\) \? "global" : toPluginScope\(body.scope\)/);
  assert.match(agents, /isRuoyiIntegrationEnabled\(\) \? "global" : requestedScope/);
});

test("RuoYi 新 MCP 固定写入用户项目目录，不接受全局范围", async () => {
  const source = await readFile("app/api/mcp/route.ts", "utf8");
  assert.match(source, /if \(isRuoyiIntegrationEnabled\(\)\) \{/);
  assert.match(source, /trustVerifiedRuoyiWorkspace\(req, project\.cwd\)/);
  assert.match(source, /\{ \.\.\.body, scope: "project" \}/);
});
