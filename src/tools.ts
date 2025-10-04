export async function fetchAndChunk(url: string): Promise<string[]> {
  const res = await fetch(url, { headers: { "User-Agent": "PagePal/1.0; (+https://example.com)" } });
  const html = await res.text();
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const chunks: string[] = [];
  const size = 1000;
  for (let i = 0; i < text.length; i += size) chunks.push(text.slice(i, i + size));
  return chunks.slice(0, 30);
}
