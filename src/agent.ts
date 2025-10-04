import { Agent } from "agents";
import type { AgentNamespace } from "agents";
import type { Ai } from "@cloudflare/workers-types";
import { fetchAndChunk } from "./tools";

type DocMap = Record<string, string[]>;

export interface AgentState {
  history: { role: "user" | "assistant"; content: string }[];
  docs: DocMap;
}

export interface Env {
  AI: Ai;
}

export class PagePalAgent extends Agent<Env, AgentState> {
  // default state if none exists yet
  initialState: AgentState = { history: [], docs: {} };

  async ingest_url({ url }: { url: string }) {
    const chunks = await fetchAndChunk(url);
    const docs = { ...this.state.docs, [url]: chunks };
    this.setState({ ...this.state, docs });
    return { ok: true, chunks: chunks.length };
  }

  async list_context() {
    return Object.keys(this.state.docs);
  }

  async chat({ message }: { message: string }) {
    const context = Object.entries(this.state.docs)
      .flatMap(([u, chunks]) => chunks.slice(0, 6).map((c) => `[${u}] ${c}`))
      .join("\n---\n");

    const system = `You are PagePal, a helpful web page assistant.
Use the provided CONTEXT if relevant. If you use it, cite the URL(s).
If the user asks to add a URL, tell them to click 'Add URL' in the UI.`;

    const prompt = `${system}\n\nCONTEXT:\n${context}\n\nUSER: ${message}\nASSISTANT:`;

    // Call Workers AI directly using the AI binding
    const result: any = await this.env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
      prompt,
      max_tokens: 400,
      temperature: 0.4
    });

    const text: string = typeof result === "string" ? result : (result.response || JSON.stringify(result));

    const nextHistory = [
      ...this.state.history,
      { role: "user", content: message },
      { role: "assistant", content: text }
    ];

    this.setState({ ...this.state, history: nextHistory });

    return { response: text };
  }
}
