# 🛡️ ContextGuardian (v1.1.0)

> **The Agent for Agents.** Maintain project context and enforce guardrails across your entire AI workforce.

ContextGuardian is an [MCP (Model Context Protocol)](https://modelcontextprotocol.io) server that acts as the "Source of Truth" for your software projects. In a world of multi-agent development, ContextGuardian ensures that every agent (Cline, Claude, Gemini, Copilot) stays aligned with your architecture, conventions, and security policies.

![ContextGuardian Demo Placeholder](https://via.placeholder.com/800x400?text=ContextGuardian+Automated+Memory+Sync+Demo)

## ✨ Features

- **🧠 Autonomous Memory Sync:** Automatically analyzes git diffs using **Gemini 2.5 Flash-Lite** to suggest surgical updates to `MEMORY.md` and `GEMINI.md`.
- **🛑 Agent Guardrails:** Enforces local security policies. Prevents AI agents from touching sensitive files (`.env`, `.git`) or running destructive commands.
- **📖 Centralized Context:** Provides a standardized interface for agents to read the latest project instructions and architectural decisions.
- **🔌 MCP Native:** Plugs into any 2026-compliant AI IDE or assistant.

## 🚀 Quick Start

### 1. Prerequisites
- Node.js v24+
- A Google AI Studio API Key (for the Suggest Tool)

### 2. Installation
```bash
git clone https://github.com/RustyDrops/context-guardian.git
cd context-guardian
npm install
npm run build
```

### 3. Configuration
Add ContextGuardian to your MCP settings (e.g., `mcp_settings.json`):

```json
{
  "mcpServers": {
    "context-guardian": {
      "command": "node",
      "args": ["C:/path/to/context-guardian/build/index.js"],
      "env": {
        "GOOGLE_AI_API_KEY": "your-key-here"
      }
    }
  }
}
```

## 🛠️ MCP Tools

| Tool | Description |
| :--- | :--- |
| `read_project_memory` | Retrieves the current `MEMORY.md` or `GEMINI.md` context. |
| `enforce_policy` | Validates agent actions against project guardrails. |
| `suggest_context_update` | Generates documentation updates based on git diffs. |

## 🛡️ Security & Privacy
ContextGuardian is **Local-First**. Your code analysis happens via the Google AI free-tier API, but the server runs on your machine. No data is stored centrally.

## 📄 License
MIT © [RustyDrops](https://github.com/RustyDrops)
