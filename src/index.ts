import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from "fs/promises";
import path from "path";

// Initialize Google AI
// In production, this should be an environment variable.
const GENAI_API_KEY = process.env.GOOGLE_AI_API_KEY || "";
const genAI = new GoogleGenerativeAI(GENAI_API_KEY);

// 1. Initialize the server
const server = new Server(
  {
    name: "ContextGuardian",
    version: "1.1.0",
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

/**
 * Handler for listing tools
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: TOOLS,
  };
});

/**
 * Handler for tool execution
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  switch (name) {
    case "read_project_memory": {
      const file = (args?.file as string) || "MEMORY.md";
      try {
        const filePath = path.join(process.cwd(), "..", file);
        const content = await fs.readFile(filePath, "utf-8");
        return {
          content: [{ type: "text", text: content }],
        };
      } catch (error) {
        return {
          content: [{ type: "text", text: `Error: Could not read ${file}.` }],
          isError: true,
        };
      }
    }

    case "enforce_policy": {
      const action = args?.action as string;
      const target = args?.target as string;
      const blockedTargets = [".env", ".git", "node_modules", "C:/Windows", "rm -rf"];
      const isBlocked = blockedTargets.some((blocked) => target.includes(blocked));

      if (isBlocked) {
        return {
          content: [{ type: "text", text: `REJECTED: Action '${action}' on '${target}' violates security policy.` }],
          isError: true,
        };
      }

      return {
        content: [{ type: "text", text: `APPROVED: Action '${action}' on '${target}' is allowed.` }],
      };
    }

    case "suggest_context_update": {
      const diff = args?.diff as string;
      const contextType = (args?.context_type as string) || "memory";
      const targetFile = contextType === "memory" ? "MEMORY.md" : "GEMINI.md";

      if (!GENAI_API_KEY) {
        return {
          content: [{ type: "text", text: "Error: GOOGLE_AI_API_KEY environment variable is not set." }],
          isError: true,
        };
      }

      try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });
        const prompt = `You are a project documentation expert. Analyze the following git diff and suggest surgical updates to the ${targetFile} file. 
        Focus on:
        - Architectural changes
        - New dependencies or setup requirements
        - Changes in project conventions
        - New major features or components
        
        Provide the suggestion as a concise list of bullet points. If no update is needed, state "No context update required."
        
        GIT DIFF:
        ${diff}`;

        const result = await model.generateContent(prompt);
        const suggestion = result.response.text();

        return {
          content: [{ type: "text", text: `SUGGESTION FOR ${targetFile}:\n\n${suggestion}` }],
        };
      } catch (error: any) {
        return {
          content: [{ type: "text", text: `Error analyzing diff: ${error.message}` }],
          isError: true,
        };
      }
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
});

/**
 * Start the server
 */
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("ContextGuardian MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
