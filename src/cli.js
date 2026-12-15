import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { DEFAULT_MODEL, ENDPOINTS, VERIFIED_MODELS } from "./catalog.js";
import { generateToolConfig, SUPPORTED_TOOLS } from "./generators.js";

export const VERSION = "1.0.0";

export function parseArgs(argv) {
  const args = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith("--")) {
      const [key, inlineValue] = token.slice(2).split("=");
      if (inlineValue !== undefined) {
        flags[key] = inlineValue;
      } else if (i + 1 < argv.length && !argv[i + 1].startsWith("--")) {
        flags[key] = argv[++i];
      } else {
        flags[key] = true;
      }
    } else if (token === "-h") {
      flags.help = true;
    } else if (token === "-v") {
      flags.version = true;
    } else {
      args.push(token);
    }
  }
  return { command: args[0] || "help", positionals: args.slice(1), flags };
}

export function formatHelp() {
  return `
Agentik CLI v${VERSION} — Utilitas & Configurator untuk Agentik.my.id (QRIS AI Gateway)

Penggunaan:
  agentik <command> [options]

Perintah:
  models                   Tampilkan daftar 8 model AI terverifikasi (atau live dengan --live)
  doctor                   Cek konektivitas edge gateway, latency, dan validitas API key
  test [model]             Kirim prompt uji coba & ukur latency + pemakaian token
  setup <tool>             Generate config siap pakai untuk IDE, CLI, atau workflow
  help                     Tampilkan bantuan ini

Tool yang didukung untuk "setup":
  ${SUPPORTED_TOOLS.join(", ")}

Opsi Umum:
  --key <agtk_live_...>    API Key Agentik (default membaca env AGENTIK_API_KEY)
  --model <model_id>       Model ID (default: ${DEFAULT_MODEL})
  --prompt <teks>          Prompt custom untuk perintah "test"
  --out <file_path>        Simpan hasil "setup" langsung ke file
  --json                   Output dalam format JSON
  --live                   Ambil daftar model langsung dari /v1/models (butuh API Key)

Contoh:
  agentik models
  agentik doctor --key agtk_live_...
  agentik test gemini-4-hydrogen
  agentik setup claude-code
  agentik setup opencode --out opencode.json

Tautan Resmi:
  Website : ${ENDPOINTS.website}
  Models  : ${ENDPOINTS.modelsPage}
  Portal  : ${ENDPOINTS.dashboard}
  Status  : ${ENDPOINTS.statusPage}
`.trim();
}

async function runModels(flags, io) {
  const apiKey = flags.key || process.env.AGENTIK_API_KEY;
  if (flags.live) {
    if (!apiKey) {
      io.error("Flag --live membutuhkan API Key (--key atau env AGENTIK_API_KEY).");
      return 1;
    }
    const res = await fetch(`${ENDPOINTS.openaiBaseUrl}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) {
      io.error(`Gagal mengambil /v1/models (HTTP ${res.status}).`);
      return 1;
    }
    const data = await res.json();
    io.log(JSON.stringify(data, null, 2));
    return 0;
  }

  if (flags.json) {
    io.log(JSON.stringify(VERIFIED_MODELS, null, 2));
    return 0;
  }

  io.log(`Katalog 8 Model AI Terverifikasi — ${ENDPOINTS.modelsPage}\n`);
  io.log("MODEL ID".padEnd(30) + "KONTEKS".padEnd(10) + "MODALITY".padEnd(10) + "REKOMENDASI");
  io.log("-".repeat(92));
  for (const m of VERIFIED_MODELS) {
    io.log(
      m.id.padEnd(30) +
        `${m.context}/${m.maxOutput}`.padEnd(10) +
        m.modality.padEnd(10) +
        m.recommendedFor
    );
  }
  return 0;
}

async function runDoctor(flags, io) {
  const apiKey = flags.key || process.env.AGENTIK_API_KEY;
  io.log("Memeriksa konektivitas Agentik.my.id Edge Gateway...\n");

  const startWeb = performance.now();
  let webOk = false;
  let webMs = 0;
  try {
    const res = await fetch(ENDPOINTS.statusPage, { method: "GET" });
    webMs = Math.round(performance.now() - startWeb);
    webOk = res.ok;
    io.log(`[${webOk ? "OK" : "WARN"}] Status Page (${ENDPOINTS.statusPage}) -> HTTP ${res.status} (${webMs} ms)`);
  } catch (err) {
    io.error(`[FAIL] Tidak dapat menjangkau ${ENDPOINTS.statusPage}: ${err.message}`);
    return 1;
  }

  const startApi = performance.now();
  try {
    const headers = apiKey ? { Authorization: `Bearer ${apiKey}` } : {};
    const res = await fetch(`${ENDPOINTS.openaiBaseUrl}/models`, { headers });
    const apiMs = Math.round(performance.now() - startApi);

    if (apiKey && res.ok) {
      const payload = await res.json();
      const count = Array.isArray(payload?.data) ? payload.data.length : "OK";
      io.log(`[OK]   API Gateway (${ENDPOINTS.openaiBaseUrl}/models) -> Authenticated, ${count} model (${apiMs} ms)`);
      return 0;
    }

    if (!apiKey && res.status === 401) {
      io.log(`[OK]   API Gateway reachable (${apiMs} ms) — HTTP 401 (set AGENTIK_API_KEY untuk verifikasi kunci)`);
      return 0;
    }

    io.error(`[WARN] API Gateway merespons HTTP ${res.status} (${apiMs} ms). Periksa API key Anda di ${ENDPOINTS.dashboard}`);
    return 1;
  } catch (err) {
    io.error(`[FAIL] Tidak dapat menjangkau ${ENDPOINTS.openaiBaseUrl}: ${err.message}`);
    return 1;
  }
}

async function runTest(positionals, flags, io) {
  const apiKey = flags.key || process.env.AGENTIK_API_KEY;
  if (!apiKey) {
    io.error(
      `API Key tidak ditemukan. Set AGENTIK_API_KEY atau gunakan --key agtk_live_...\nBuat API Key QRIS di: ${ENDPOINTS.dashboard}`
    );
    return 1;
  }

  const model = positionals[0] || flags.model || DEFAULT_MODEL;
  const prompt = flags.prompt || "Jawab singkat dalam 1 kalimat: konfirmasi koneksi API Agentik aktif.";
  const start = performance.now();

  const res = await fetch(`${ENDPOINTS.openaiBaseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 120,
    }),
  });

  const elapsed = Math.round(performance.now() - start);
  const body = await res.json().catch(() => ({}));

  if (!res.ok) {
    io.error(`Request gagal (HTTP ${res.status}, ${elapsed} ms): ${JSON.stringify(body)}`);
    return 1;
  }

  const reply = body?.choices?.[0]?.message?.content?.trim() || "(kosong)";
  const usage = body?.usage || {};

  if (flags.json) {
    io.log(JSON.stringify({ model, latencyMs: elapsed, usage, reply }, null, 2));
    return 0;
  }

  io.log(`Model   : ${model}`);
  io.log(`Latency : ${elapsed} ms`);
  if (usage.total_tokens !== undefined) {
    io.log(`Tokens  : prompt=${usage.prompt_tokens}, completion=${usage.completion_tokens}, total=${usage.total_tokens}`);
  }
  io.log(`\nResponse:\n${reply}`);
  return 0;
}

function runSetup(positionals, flags, io) {
  const tool = positionals[0];
  if (!tool) {
    io.error(`Sebutkan nama tool. Contoh: agentik setup claude-code\nPilihan: ${SUPPORTED_TOOLS.join(", ")}`);
    return 1;
  }

  const generated = generateToolConfig(tool, {
    apiKey: flags.key,
    model: flags.model,
  });

  if (flags.out) {
    const targetPath = resolve(process.cwd(), String(flags.out));
    writeFileSync(targetPath, `${generated.content}\n`, "utf8");
    io.log(`[OK] Config ${generated.summary} ditulis ke: ${targetPath}`);
    return 0;
  }

  io.log(`# ${generated.summary}\n`);
  if (generated.shellBash) {
    io.log("## Bash / Zsh");
    io.log(generated.shellBash);
    io.log("\n## Windows PowerShell");
    io.log(generated.shellPowerShell);
    io.log("\n## ~/.claude/settings.json");
  }
  io.log(generated.content);
  return 0;
}

export async function runCli(argv, io = { log: console.log, error: console.error }) {
  const { command, positionals, flags } = parseArgs(argv);

  if (flags.version || command === "version") {
    io.log(`agentik-cli v${VERSION}`);
    return 0;
  }

  if (flags.help || command === "help") {
    io.log(formatHelp());
    return 0;
  }

  try {
    switch (command) {
      case "models":
        return await runModels(flags, io);
      case "doctor":
        return await runDoctor(flags, io);
      case "test":
        return await runTest(positionals, flags, io);
      case "setup":
        return runSetup(positionals, flags, io);
      default:
        io.error(`Perintah tidak dikenali: "${command}". Jalankan "agentik help" untuk melihat daftar perintah.`);
        return 1;
    }
  } catch (err) {
    io.error(`Error: ${err.message}`);
    return 1;
  }
}
