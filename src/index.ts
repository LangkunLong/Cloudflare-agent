import { getAgentByName, routeAgentRequest, type AgentNamespace } from "agents";
import type { Ai } from "@cloudflare/workers-types";
import { PagePalAgent } from "./agent";

interface Env {
  AI: Ai;
  PagePalAgent: AgentNamespace<PagePalAgent>;
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "content-type"
    }
  });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    // First, allow the helper to route /agents/:agent/:name to the correct Agent
    const routed = await routeAgentRequest(request, env as any);
    if (routed) return routed;

    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "content-type",
          "Access-Control-Allow-Methods": "GET,POST,OPTIONS"
        }
      });
    }

    if (url.pathname === "/health") {
      return json({ ok: true });
    }

    // Simple HTTP endpoints that proxy to a named Agent instance
    if (url.pathname === "/ingest" && request.method === "POST") {
      const { sessionId, url: pageUrl } = await request.json() as { sessionId: string; url: string };
      const agent = await getAgentByName(env.PagePalAgent, sessionId);
      const result = await agent.ingest_url({ url: pageUrl });
      return json(result);
    }

    if (url.pathname === "/chat" && request.method === "POST") {
      const { sessionId, message } = await request.json() as { sessionId: string; message: string };
      const agent = await getAgentByName(env.PagePalAgent, sessionId);
      const result = await agent.chat({ message });
      return json(result);
    }

    return new Response("Not found", { status: 404 });
  }
};
