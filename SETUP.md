# 🛠️ ContextGuardian Setup Guide (2026)

This guide covers how to set up and run ContextGuardian in both **Local** and **Remote** modes.

## 1. Local Mode (Stdio)
Best for personal use within IDEs like Cursor, VS Code, or Windsurf.

### Prerequisites
- Node.js v24+
- Google AI Studio API Key (set as environment variable)

### Steps
1. **Build the project:**
   ```bash
   cd context-guardian
   npm install
   npm run build
   ```
2. **Add to your MCP Settings:**
   Find your `mcp_settings.json` (location varies by IDE) and add:
   ```json
   "context-guardian": {
     "command": "node",
     "args": ["C:/Users/rusty/Documents/OneDrive/Code Projects/A1-Random/context-guardian/build/index.js"],
     "env": {
       "GOOGLE_AI_API_KEY": "YOUR_KEY_HERE"
     }
   }
   ```

---

## 2. Remote Mode (SSE/Docker)
Best for 24/7 hosting on a VPS (e.g., Oracle Cloud Free Tier).

### Steps
1. **Clone the repo** on your server.
2. **Create a `.env` file** in the project root:
   ```env
   GOOGLE_AI_API_KEY=YOUR_KEY_HERE
   PORT=8000
   ```
3. **Launch with Docker Compose:**
   ```bash
   docker-compose up -d --build
   ```
4. **Endpoint:** Your server will be accessible at `http://<vps-ip>:8000/mcp`.

---

## 🔧 Troubleshooting
- **Error: Unknown tool:** Ensure you have run `npm run build` after making changes to `index.ts`.
- **SSE Connection Failed:** Check that your VPS firewall allows inbound traffic on port `8000`.
- **Suggest Tool Fails:** Verify your `GOOGLE_AI_API_KEY` is valid and has access to `gemini-2.5-flash-lite`.
