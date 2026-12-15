import { DEFAULT_MODEL, ENDPOINTS, VERIFIED_MODELS } from "./catalog.js";

const PLACEHOLDER_KEY = "agtk_live_your_api_key_here";

export const SUPPORTED_TOOLS = Object.freeze([
  "claude-code",
  "cursor",
  "cline",
  "roo-code",
  "codex",
  "opencode",
  "continue",
  "n8n",
  "env",
]);

/**
 * Generate ready-to-use configuration snippet for a supported AI tool.
 * @param {string} tool
 * @param {{ apiKey?: string, model?: string }} [options]
 */
export function generateToolConfig(tool, options = {}) {
  const normalized = String(tool || "").trim().toLowerCase();
  const apiKey = options.apiKey || process.env.AGENTIK_API_KEY || PLACEHOLDER_KEY;
  const model = options.model || DEFAULT_MODEL;

  switch (normalized) {
    case "claude-code":
      return {
        tool: "claude-code",
        filename: "claude-code-settings.json",
        summary: "Claude Code CLI (Anthropic Messages Mode — /v1/messages)",
        shellBash: [
          `export ANTHROPIC_BASE_URL="${ENDPOINTS.anthropicBaseUrl}"`,
          `export ANTHROPIC_API_KEY="${apiKey}"`,
          `export ANTHROPIC_MODEL="${model}"`,
          "claude",
        ].join("\n"),
        shellPowerShell: [
          `$env:ANTHROPIC_BASE_URL = "${ENDPOINTS.anthropicBaseUrl}"`,
          `$env:ANTHROPIC_API_KEY  = "${apiKey}"`,
          `$env:ANTHROPIC_MODEL    = "${model}"`,
          "claude",
        ].join("\n"),
        content: JSON.stringify(
          {
            env: {
              ANTHROPIC_BASE_URL: ENDPOINTS.anthropicBaseUrl,
              ANTHROPIC_API_KEY: apiKey,
              ANTHROPIC_MODEL: model,
              ANTHROPIC_SMALL_FAST_MODEL: DEFAULT_MODEL,
            },
          },
          null,
          2
        ),
      };

    case "cursor":
      return {
        tool: "cursor",
        filename: "cursor-settings.json",
        summary: "Cursor IDE (OpenAI Compatible — Override OpenAI Base URL)",
        content: JSON.stringify(
          {
            "openai.baseUrl": ENDPOINTS.openaiBaseUrl,
            "openai.apiKey": apiKey,
            models: VERIFIED_MODELS.map((m) => m.id),
          },
          null,
          2
        ),
      };

    case "cline":
    case "roo-code":
      return {
        tool: normalized,
        filename: `${normalized}-profile.json`,
        summary: `${normalized === "cline" ? "Cline" : "Roo Code"} VS Code (OpenAI Compatible)`,
        content: JSON.stringify(
          {
            apiProvider: "openai",
            openAiBaseUrl: ENDPOINTS.openaiBaseUrl,
            openAiApiKey: apiKey,
            openAiModelId: model,
            openAiCustomModelInfo: {
              maxTokens: 65536,
              contextWindow: 1000000,
              supportsImages: model.startsWith("gemini-4"),
            },
          },
          null,
          2
        ),
      };

    case "codex":
      return {
        tool: "codex",
        filename: "codex-config.toml",
        summary: "Codex CLI (OpenAI Responses API — /v1/responses)",
        content: [
          `model = "${model}"`,
          `model_provider = "agentik"`,
          "",
          "[model_providers.agentik]",
          'name = "Agentik.my.id"',
          `base_url = "${ENDPOINTS.openaiBaseUrl}"`,
          'env_key = "AGENTIK_API_KEY"',
          'wire_api = "responses"',
        ].join("\n"),
      };

    case "opencode":
      return {
        tool: "opencode",
        filename: "opencode.json",
        summary: "OpenCode CLI (OpenAI Compatible Provider)",
        content: JSON.stringify(
          {
            $schema: "https://opencode.ai/config.json",
            provider: {
              agentik: {
                npm: "@ai-sdk/openai-compatible",
                name: "Agentik.my.id",
                options: {
                  baseURL: ENDPOINTS.openaiBaseUrl,
                  apiKey: "{env:AGENTIK_API_KEY}",
                },
                models: Object.fromEntries(
                  VERIFIED_MODELS.map((m) => [m.id, { name: `${m.name} (${m.context})` }])
                ),
              },
            },
            model: `agentik/${model}`,
          },
          null,
          2
        ),
      };

    case "continue":
      return {
        tool: "continue",
        filename: "continue-config.yaml",
        summary: "Continue.dev (~/.continue/config.yaml)",
        content: [
          "name: Agentik Indonesia Workspace",
          "version: 1.0.0",
          "schema: v1",
          "models:",
          "  - name: Gemini 4 Hydrogen (Default Hemat)",
          "    provider: openai",
          `    apiBase: ${ENDPOINTS.openaiBaseUrl}`,
          `    apiKey: ${apiKey}`,
          `    model: ${model}`,
          "    roles:",
          "      - chat",
          "      - edit",
          "      - apply",
          "      - autocomplete",
          "  - name: Gemini 4 Neon (Arsitektur & Refactor)",
          "    provider: openai",
          `    apiBase: ${ENDPOINTS.openaiBaseUrl}`,
          `    apiKey: ${apiKey}`,
          "    model: gemini-4-neon",
          "    roles:",
          "      - chat",
          "      - edit",
        ].join("\n"),
      };

    case "n8n":
      return {
        tool: "n8n",
        filename: "n8n-openai-credential.json",
        summary: "n8n OpenAI Chat Model Credential",
        content: JSON.stringify(
          {
            credentialType: "openAiApi",
            name: "Agentik.my.id (QRIS Gateway)",
            data: {
              apiKey,
              url: ENDPOINTS.openaiBaseUrl,
            },
            defaultModel: model,
          },
          null,
          2
        ),
      };

    case "env":
      return {
        tool: "env",
        filename: ".env.agentik",
        summary: "Universal .env template (OpenAI + Anthropic)",
        content: [
          "# Konfigurasi Agentik.my.id — https://agentik.my.id/dashboard",
          `AGENTIK_API_KEY=${apiKey}`,
          `OPENAI_BASE_URL=${ENDPOINTS.openaiBaseUrl}`,
          `OPENAI_API_KEY=${apiKey}`,
          `ANTHROPIC_BASE_URL=${ENDPOINTS.anthropicBaseUrl}`,
          `ANTHROPIC_API_KEY=${apiKey}`,
          `AGENTIK_MODEL=${model}`,
        ].join("\n"),
      };

    default:
      throw new Error(
        `Tool tidak dikenali: "${tool}". Pilihan tersedia: ${SUPPORTED_TOOLS.join(", ")}`
      );
  }
}
