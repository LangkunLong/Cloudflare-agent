
const chatEl = document.getElementById("chat");
const ctxEl = document.getElementById("ctx");
const apiInput = document.getElementById("api");
const API_BASE = () => (apiInput.value.trim() || location.origin.replace(/\/$/, ""));
const sessionId = crypto.getRandomValues(new Uint32Array(1))[0].toString(16);

function addBubble(role, text) {
  const div = document.createElement("div");
  div.className = `bubble ${role}`;
  div.textContent = text;
  chatEl.appendChild(div);
  chatEl.scrollTop = chatEl.scrollHeight;
}

async function refreshCtx() {
  // Since list_context is not exposed over HTTP, we simply hint the user
  ctxEl.textContent = `Session: ${sessionId}`;
}

document.getElementById("ingest").onclick = async () => {
  const url = document.getElementById("url").value.trim();
  if (!url) return;
  addBubble("system", `Ingesting ${url}…`);
  const res = await fetch(`${API_BASE()}/ingest`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId, url })
  });
  const j = await res.json();
  addBubble("system", `Added ${url} (${j.chunks} chunks).`);
  await refreshCtx();
};

document.getElementById("send").onclick = async () => {
  const message = document.getElementById("msg").value.trim();
  if (!message) return;
  addBubble("user", message);
  document.getElementById("msg").value = "";
  const res = await fetch(`${API_BASE()}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId, message })
  });
  const j = await res.json();
  addBubble("assistant", j.response);
};

refreshCtx();
