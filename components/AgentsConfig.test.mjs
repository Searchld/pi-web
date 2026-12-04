import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

import { createJiti } from "jiti";

const source = await readFile(new URL("./AgentsConfig.tsx", import.meta.url), "utf8");
const jiti = createJiti(import.meta.url, { tsconfigPaths: true });
const { editableProfile, profileModelBase } = await jiti.import("./agents-config-helpers.ts");

test("a dirty draft is confirmed before another profile replaces it", () => {
  // The list's profile is the saved baseline, so every draft discard path asks first.
  for (const start of ["const selectProfile", "const beginCreate", "const beginDuplicate"]) {
    const block = source.slice(source.indexOf(start), source.indexOf("\n  };", source.indexOf(start)));
    assert.match(block, /if \([^\n]*!confirmDiscardDraft\(\)\) return;/, start);
  }
  assert.match(source, /window\.confirm\(t\("settings\.discardChanges"\)\)/);
  assert.match(source, /onDirtyChange\?\.\(dirty\)/);
  // A tool switched off and on again goes last; the allow-list is the same.
  assert.match(source, /!sameSettingsDraft\(withSortedTools\(draft\), withSortedTools\(savedDraft\)\)/);
});

test("editor draft preserves named and empty selections independently of activation", () => {
  for (const skills of [["review", "audit"], []]) {
    const draft = editableProfile({ name: "reviewer", tools: [], loadSkills: false, skills });
    assert.equal(draft.loadSkills, false);
    assert.deepEqual(Array.from(draft.skills ?? ["LOST"]), skills);
    draft.skills.push("new");
    assert.notEqual(draft.skills.length, skills.length);
  }
  for (const extensions of [["codegraph"], []]) {
    const draft = editableProfile({ name: "reviewer", tools: [], loadExtensions: true, extensions });
    assert.deepEqual(Array.from(draft.extensions ?? ["LOST"]), extensions);
  }
});

test("draft backfills MCP as off and keeps an explicit choice", () => {
  assert.equal(editableProfile({ name: "legacy", tools: [], loadSkills: false, loadExtensions: false }).mcp, "off");
  for (const mcp of ["on", "off"]) {
    assert.equal(editableProfile({ name: "reviewer", tools: [], loadSkills: false, loadExtensions: false, mcp }).mcp, mcp);
  }
});

test("draft backfills code mode for legacy profiles and keeps an explicit choice", () => {
  // Profiles written before the setting existed have no value: code mode stays disabled.
  assert.equal(editableProfile({ name: "legacy", tools: [], loadSkills: false, loadExtensions: false }).codemode, "off");
  // An explicit choice survives the draft, so duplicating a profile keeps it too.
  for (const codemode of ["on", "off", "inherit"]) {
    const draft = editableProfile({ name: "reviewer", tools: [], loadSkills: false, loadExtensions: false, codemode });
    assert.equal(draft.codemode, codemode);
  }
});

test("RuoYi subagent profiles default to the global scope", () => {
  const declaration = source.slice(source.indexOf("function defaultSubagentProfileScope("), source.indexOf("const EMPTY_PROFILE"));
  const code = ts.transpileModule(declaration, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
  const defaultScope = vm.runInNewContext(`${code}; defaultSubagentProfileScope`);
  assert.equal(defaultScope(), "global");
  assert.match(source, /isRuoyiIntegration \? \["global"\] : \["global", "project"\]/);
  assert.match(source, /\{creating \? \(\s*<ConfigSaveTarget/);
});

test("built-in profile text is localized without changing profile names", () => {
  const declaration = source.slice(source.indexOf("const BUILTIN_PROFILE_TEXT_KEYS"), source.indexOf("function Field("));
  const code = ts.transpileModule(declaration, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
  const { builtInProfileText, profileLabel } = vm.runInNewContext(`${code}; ({ builtInProfileText, profileLabel })`);
  const t = (key) => ({
    "agents.builtin.generalPurpose": "通用",
    "agents.builtin.explore": "探索",
    "agents.builtin.plan": "规划",
    "agents.builtin.exploreDescription": "快速检查代码库，不修改文件",
    "agents.builtin.explorePrompt": "检查代码库以回答委派的问题。不要修改文件。报告具体发现，并附上文件路径和相关符号。",
  })[key];

  const explore = {
    scope: "builtin",
    name: "explore",
    displayName: "Explore",
    description: "Quickly inspect a codebase without modifying it",
    systemPrompt: "Explore the codebase to answer the delegated question. Do not modify files. Report concrete findings with file paths and relevant symbols.",
  };
  assert.equal(profileLabel(explore, t), "探索");
  assert.equal(builtInProfileText(explore, "description", explore.description, t), "快速检查代码库，不修改文件");
  assert.equal(builtInProfileText(explore, "prompt", explore.systemPrompt, t), "检查代码库以回答委派的问题。不要修改文件。报告具体发现，并附上文件路径和相关符号。");
  assert.equal(profileLabel({ scope: "builtin", name: "other", displayName: "Other" }, t), "Other");
  assert.equal(profileLabel({ scope: "global", name: "explore", displayName: "自定义探索" }, t), "自定义探索");
});

test("a profile model's pi :level suffix names its base model; a listed colon id matches whole", () => {
  const base = profileModelBase;
  const listed = new Set(["openai/gpt-5", "ollama/qwen3:8b", "local/tuned:high"]);
  const isListed = (reference) => listed.has(reference);
  assert.equal(base("openai/gpt-5:high", isListed), "openai/gpt-5");
  assert.equal(base("openai/gpt-5", isListed), "openai/gpt-5");
  assert.equal(base("ollama/qwen3:8b", isListed), "ollama/qwen3:8b");
  assert.equal(base("local/tuned:high", isListed), "local/tuned:high");
  assert.equal(base("openai/gpt-5:turbo", isListed), "openai/gpt-5:turbo");
  assert.equal(base("openai/gpt-5:", isListed), "openai/gpt-5:");
});
