# Project Instructions: ContextGuardian

## Core Mission
ContextGuardian is an MCP server that maintains project context and enforces safety guardrails for AI agents.

## Architectural Conventions
- **ESM-First:** The project uses TypeScript with Node.js ESM (`type: module`).
- **MCP v1.29:** Uses the stable Model Context Protocol SDK.
- **Stateless Tools:** Tools should be stateless where possible, relying on the file system for persistence.

## Workflow
1. Use `read_project_memory` to understand current state.
2. Perform development tasks.
3. Use `suggest_context_update` with a git diff to identify documentation updates.
4. Apply updates to `MEMORY.md` or `GEMINI.md`.

## Guardrails
- NEVER modify `.env` or `.git` folders.
- ALWAYS validate destructive commands through `enforce_policy`.
