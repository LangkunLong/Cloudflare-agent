# PagePal — Cloudflare Agents + Workers AI demo

A polished, minimal AI app that meets Cloudflare’s “AI-powered application” assignment:

- **LLM**: Workers AI — `@cf/meta/llama-3.3-70b-instruct-fp8-fast`
- **Workflow / coordination**: Cloudflare **Agents SDK** (stateful, runs on Durable Objects)
- **User input**: simple **Pages** web UI (chat)
- **Memory/state**: per-session Durable Object (SQLite-backed state via Agents)

https://developers.cloudflare.com/agents/ · https://agents.cloudflare.com/

## Demo flow

1) Paste a link and click **Add URL**.  
2) Ask questions like “Summarize and cite key points,” then follow up.

Each session maps to a unique Agent instance; the Agent stores your chat history and the page chunks in SQLite-backed state.

## Project structure

```
pagepal/
  wrangler.jsonc
  package.json
  tsconfig.json
  src/
    agent.ts        # Agent with memory + LLM calls
    index.ts        # Worker entry: routes HTTP to a named Agent
    tools.ts        # tiny HTML->text chunker
  web/              # Cloudflare Pages frontend
    index.html
    app.js
    styles.css
```

## Quick start

```bash
# 0) Prereqs
# - Node 18+
# - Cloudflare account + Wrangler (npx wrangler login)

# 1) Install
npm i

# 2) Dev
npm run dev
# -> http://127.0.0.1:8787 (Worker). Open web/index.html in live server or deploy Pages (below).

# 3) Deploy the Worker (Agent)
npm run deploy

# 4) Deploy the UI on Pages
npm run pages:deploy  # deploys the /web folder to Cloudflare Pages
# In the UI, set the API base to your Worker URL if it differs from the Pages domain.
```

## Configuration (Wrangler)

This repo uses `wrangler.jsonc` with:
- **Durable Objects** binding for the Agent class (must match the class name).
- **SQLite-backed storage** via `new_sqlite_classes` (required for state).
- **Workers AI** binding `AI` for model calls.

```jsonc
{
  "main": "src/index.ts",
  "ai": { "binding": "AI" },
  "durable_objects": {
    "bindings": [{ "name": "PagePalAgent", "class_name": "PagePalAgent" }]
  },
  "migrations": [{ "tag": "v1", "new_sqlite_classes": ["PagePalAgent"] }]
}
```

> Agent SDK usage (imports, routing helpers, client APIs): see **Agents API** docs.  
> Workers AI model IDs, including `@cf/meta/llama-3.3-70b-instruct-fp8-fast`: see **Workers AI** model catalog.

## How it works

- `PagePalAgent` extends the Agents `Agent` class. It keeps `history` and a per-URL set of text chunks in its state.
- `/ingest` → calls `agent.ingest_url({ url })` → fetches & chunks the page → stores chunks in state.
- `/chat` → builds a contextual prompt from memory → calls Workers AI (Llama 3.3 70B) → appends to history and returns text.
- `routeAgentRequest` is wired in case you later add WebSocket/Realtime features or React hooks from `agents/react`.

## Stretch goals

- **Workflows**: add a long-running crawl/summarize Workflow that writes back into the Agent state.
- **Vectorize**: embed chunks, perform top‑k retrieval before prompting.
- **Realtime**: WebRTC voice front‑end; stream responses via SSE/WebSockets.

## Troubleshooting tips

- If you see SQL errors, ensure your migration uses **`new_sqlite_classes`** and the class name matches.
- If you change the Agent class name, bump the migration `tag`.

## License

MIT
