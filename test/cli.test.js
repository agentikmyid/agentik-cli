import test from "node:test";
import assert from "node:assert/strict";
import { ENDPOINTS, VERIFIED_MODELS } from "../src/catalog.js";
import { generateToolConfig, SUPPORTED_TOOLS } from "../src/generators.js";
import { parseArgs, runCli } from "../src/cli.js";

test("catalog exposes 8 verified models and live endpoints", () => {
  assert.equal(VERIFIED_MODELS.length, 8);
  assert.equal(ENDPOINTS.openaiBaseUrl, "https://api.agentik.my.id/v1");
  assert.equal(ENDPOINTS.anthropicBaseUrl, "https://api.agentik.my.id");
});

test("parseArgs handles commands, positionals, and flags", () => {
  const parsed = parseArgs(["setup", "claude-code", "--model", "gemini-4-neon", "--out=settings.json"]);
  assert.equal(parsed.command, "setup");
  assert.deepEqual(parsed.positionals, ["claude-code"]);
  assert.equal(parsed.flags.model, "gemini-4-neon");
  assert.equal(parsed.flags.out, "settings.json");
});

test("generateToolConfig generates valid configs for all supported tools", () => {
  for (const tool of SUPPORTED_TOOLS) {
    const out = generateToolConfig(tool, {
      apiKey: "agtk_live_test_123",
      model: "gemini-4-hydrogen",
    });
    assert.ok(out.content.length > 20, `Empty config for ${tool}`);
    if (out.filename.endsWith(".json")) {
      assert.doesNotThrow(() => JSON.parse(out.content), `Invalid JSON for ${tool}`);
    }
  }
});

test("generateToolConfig rejects unknown tools", () => {
  assert.throws(() => generateToolConfig("unknown-tool"), /Tool tidak dikenali/);
});

test("runCli models --json outputs valid JSON array of 8 models", async () => {
  const logs = [];
  const code = await runCli(["models", "--json"], {
    log: (msg) => logs.push(msg),
    error: () => {},
  });
  assert.equal(code, 0);
  const parsed = JSON.parse(logs.join("\n"));
  assert.equal(parsed.length, 8);
});

test("runCli setup claude-code outputs Anthropic base URL without /v1", async () => {
  const logs = [];
  const code = await runCli(["setup", "claude-code", "--key", "agtk_live_demo"], {
    log: (msg) => logs.push(msg),
    error: () => {},
  });
  assert.equal(code, 0);
  const output = logs.join("\n");
  assert.match(output, /https:\/\/api\.agentik\.my\.id"/);
  assert.doesNotMatch(output, /ANTHROPIC_BASE_URL.*\/v1/);
});
