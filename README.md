# 🛠️ Agentik CLI (`agentik-cli`)

[![Website](https://img.shields.io/badge/Gateway-agentik.my.id-0070f3?style=flat-square&logo=cloudflare&logoColor=white)](https://agentik.my.id)
[![Models](https://img.shields.io/badge/Models-8%20Verified%20Models-00A67E?style=flat-square)](https://agentik.my.id/models)
[![Payment](https://img.shields.io/badge/QRIS-Mulai%20Rp10K-E31E24?style=flat-square)](https://agentik.my.id/dashboard)
[![Node](https://img.shields.io/badge/Node.js-%3E%3D18-339933?style=flat-square&logo=node.js&logoColor=white)](package.json)
[![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](LICENSE)

CLI ringan (**zero dependencies**, Node.js 18+) untuk developer Indonesia yang memakai **[Agentik.my.id](https://agentik.my.id)** — AI API Gateway prabayar via QRIS tanpa kartu kredit USD.

*Zero-dependency Node.js CLI to verify gateway connectivity, list verified models, benchmark latency, and auto-generate configurations for Claude Code CLI, Cursor, Cline, Roo Code, Codex CLI, OpenCode, Continue.dev, and n8n.*

---

## ✨ Fitur Utama

- **`agentik doctor`** — Cek konektivitas edge gateway `api.agentik.my.id`, status layanan, latency, dan validitas API Key (`agtk_live_...`).
- **`agentik models`** — Tampilkan daftar **[8 model AI terverifikasi](https://agentik.my.id/models)** (`gemini-4-hydrogen`, `gemini-4-neon`, `deepseek-v4.1-flash`, `glm-5.3`, dll.) atau ambil live via `--live`.
- **`agentik test [model]`** — Kirim prompt uji coba cepat dan lihat latency (ms) serta pemakaian token.
- **`agentik setup <tool>`** — Generate konfigurasi siap pakai untuk **Claude Code CLI, Cursor, Cline, Roo Code, Codex CLI, OpenCode, Continue.dev, n8n, dan `.env`**.

---

## 🚀 Instalasi & Cara Pakai

### Clone & Jalankan Lokal
```bash
git clone https://github.com/agentikmyid/agentik-cli.git
cd agentik-cli
npm link
agentik help
```

Atau jalankan langsung tanpa install global:
```bash
node bin/agentik.js models
node bin/agentik.js doctor
```

---

## 📋 Contoh Perintah

### 1. Lihat Katalog 8 Model AI
```bash
agentik models
agentik models --json
```

### 2. Cek Kesehatan Koneksi & API Key
```bash
export AGENTIK_API_KEY="agtk_live_your_api_key_here"
agentik doctor
```

### 3. Uji Prompt & Ukur Latency Model
```bash
agentik test gemini-4-hydrogen
agentik test gemini-4-neon --prompt "Review arsitektur microservices dalam 3 poin."
```

### 4. Auto-Generate Config untuk IDE / CLI / Workflow
```bash
# Claude Code CLI (Anthropic Messages API — /v1/messages)
agentik setup claude-code

# OpenCode (langsung tulis ke file opencode.json)
agentik setup opencode --out opencode.json

# Codex CLI (OpenAI Responses API — /v1/responses)
agentik setup codex --out config.toml

# Cursor / Cline / Roo Code / Continue.dev / n8n / .env
agentik setup cursor
agentik setup roo-code
agentik setup continue --out config.yaml
agentik setup n8n
agentik setup env --out .env
```

---

## 🧪 Menjalankan Unit Test

```bash
npm test
```

---

## 🌐 Ekosistem Repositori Agentik Lainnya

- 🤖 **[agentik-code](https://github.com/agentikmyid/agentik-code)** — Autonomous AI Coding Agent CLI (alternatif ringan Claude Code / OpenCode) berbasis terminal dengan tool calling, diff preview, dan switch 8 model QRIS.
- ⚡ **[cara-pakai-claude-cursor-tanpa-kartu-kredit](https://github.com/agentikmyid/cara-pakai-claude-cursor-tanpa-kartu-kredit)** — Panduan lengkap per tool & folder `configs/` siap pakai untuk IDE, CLI, dan n8n.
- 🏛️ **[financial-ai-agent-architectures](https://github.com/agentikmyid/financial-ai-agent-architectures)** — 12 bab cetak biru & skrip Python untuk Multi-Agent Trading System dan Agentic RAG Keuangan.
- 🏠 **[Profil Resmi @agentikmyid](https://github.com/agentikmyid)** — Ringkasan ekosistem dan tautan resmi.

---

Belum punya API Key? **[Daftar & Top-up QRIS Mulai Rp 10.000 di Agentik.my.id](https://agentik.my.id/dashboard)** · Status Layanan: **[agentik.my.id/status](https://agentik.my.id/status)** · Telegram: **[@agentikmyid](https://t.me/agentikmyid)**.
