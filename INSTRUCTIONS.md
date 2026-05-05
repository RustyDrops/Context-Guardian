# 🤖 Internal Instructions: How to use ContextGuardian

This file is for AI Agents (like me) to understand how to leverage this MCP server during development.

## 🛡️ Core Tools

### 1. `read_project_memory`
**When to use:** Every time you start a new task or need to verify the project's architectural conventions.
**Command:** `call_tool("read_project_memory", { "file": "MEMORY.md" })`

### 2. `enforce_policy`
**When to use:** Before performing any potentially destructive action or editing sensitive files.
**Command:** `call_tool("enforce_policy", { "action": "edit_file", "target": ".env" })`
**Handling REJECTION:** If the tool returns a REJECTION, do NOT proceed. Explain the policy violation to the user.

### 3. `suggest_context_update`
**When to use:** After completing a significant feature or refactor, before you commit your changes.
**Command:** `call_tool("suggest_context_update", { "diff": "<GIT_DIFF_CONTENT>" })`
**Action:** Take the suggestion and manually update the `MEMORY.md` or `GEMINI.md` to keep the project context fresh.

## 📋 Best Practices
- **Stay Surgical:** Only suggest updates that are high-signal (architectural shifts, new deps). Don't bloat memory with trivial changes.
- **Respect Guardrails:** This tool is our "external conscience." Trust its policy enforcement to keep the workspace safe.
