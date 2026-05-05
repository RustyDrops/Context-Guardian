import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from "fs/promises";
import path from "path";
import express from "express";
import cors from "cors";

// Initialize Google AI
const GENAI_API_KEY = process.env.GOOGLE_AI_API_KEY || "";
const genAI = new GoogleGenerativeAI(GENAI_API_KEY);

// Initialize the MCP Server
const server = new Server(
  {
    name: "ContextGuardian",
    version: "1.2.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

/**
 * Tool definitions
 */
const TOOLS = [
  {
    name: "read_project_memory",
    description: "Read the project's persistent memory (MEMORY.md) or instructions (GEMINI.md).",
    inputSchema: {
      type: "object",
      properties: {
        file: {
          type: "string",
          enum: ["MEMORY.md", "GEMINI.md"],
          default: "MEMORY.md",
        },
      },
    },
  },
  {
    name: "enforce_policy",
    description: "Check if an agent action is allowed within this project's guardrails.",
    inputSchema: {
      type: "object",
      properties: {
        action: {
          type: "string",
          description: "The action the agent wants to perform (e.g., 'edit_file', 'run_command')",
        },
        target: {
          type: "string",
          description: "The target of the action (e.g., '.env', 'rm -rf')",
        },
      },
      required: ["action", "target"],
    },
  },
  {
    name: "suggest_context_update",
    description: "Analyze a git diff and suggest updates to MEMORY.md or GEMINI.md.",
    inputSchema: {
      type: "object",
      properties: {
        diff: {
          type: "string",
          description: "The git diff to analyze.",
        },
        context_type: {
          type: "string",
          enum: ["memory", "instructions"],
          default: "memory",
          description: "Target file: 'memory' for MEMORY.md, 'instructions' for GEMINI.md.",
        },
      },
      required: ["diff"],
    },
  },
];

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  switch (name) {
    case "read_project_memory": {
      const file = (args?.file as string) || "MEMORY.md";
      try {
        const filePath = path.join(process.cwd(), "..", file);
        const content = await fs.readFile(filePath, "utf-8");
        return { content: [{ type: "text", text: content }] };
      } catch (error) {
        return { content: [{ type: "text", text: `Error: Could not read ${file}.` }], isError: true };
      }
    }

    case "enforce_policy": {
      const action = args?.action as string;
      const target = args?.target as string;
      const blockedTargets = [".env", ".git", "node_modules", "C:/Windows", "rm -rf"];
      const isBlocked = blockedTargets.some((blocked) => target.includes(blocked));
      if (isBlocked) {
        return { content: [{ type: "text", text: `REJECTED: Action '${action}' on '${target}' violates security policy.` }], isError: true };
      }
      return { content: [{ type: "text", text: `APPROVED: Action '${action}' on '${target}' is allowed.` }] };
    }

    case "suggest_context_update": {
      const diff = args?.diff as string;
      const contextType = (args?.context_type as string) || "memory";
      const targetFile = contextType === "memory" ? "MEMORY.md" : "GEMINI.md";

      if (!GENAI_API_KEY) {
        return { content: [{ type: "text", text: "Error: GOOGLE_AI_API_KEY is not set." }], isError: true };
      }

      try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });
        const prompt = `Analyze this git diff and suggest surgical updates for ${targetFile}:\n\n${diff}`;
        const result = await model.generateContent(prompt);
        return { content: [{ type: "text", text: `SUGGESTION FOR ${targetFile}:\n\n${result.response.text()}` }] };
      } catch (error: any) {
        return { content: [{ type: "text", text: `Error: ${error.message}` }], isError: true };
      }
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
});

/**
 * START MODES
 * 1. Remote Mode (SSE): Default if 'PORT' is set.
 * 2. Local Mode (Stdio): Default otherwise.
 */
async function main() {
  const PORT = process.env.PORT;

  if (PORT) {
    // Remote Mode via SSE/Express
    const app = express();
    app.use(cors());
    app.use(express.json());

    let transport: SSEServerTransport;

    app.get("/mcp", async (req, res) => {
      console.error("New SSE connection established");
      transport = new SSEServerTransport("/message", res);
      await server.connect(transport);
    });

    app.post("/message", async (req, res) => {
      if (transport) {
        await transport.handlePostMessage(req, res);
      } else {
        res.status(400).send("No active SSE session");
      }
    });

    app.listen(PORT, () => {
      console.error(`ContextGuardian (Remote) running on port ${PORT}`);
      console.error(`SSE Endpoint: http://localhost:${PORT}/mcp`);
    });
  } else {
    // Local Mode via Stdio
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("ContextGuardian (Local) running on stdio");
  }
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
