// Pure functions: no browser APIs, so they can be tested with Node.
export function chunkText(text, where, size = 500, overlap = 100) {
  const t = text.replace(/\s+/g, " ").trim(), out = [];
  for (let i = 0; i < t.length; ) {
    let end = Math.min(i + size, t.length);
    if (end < t.length) {
      const cut = Math.max(t.lastIndexOf(". ", end - 1) + 1, t.lastIndexOf(" ", end));
      if (cut > i + size / 2) end = cut;
    }
    out.push({ text: t.slice(i, end).trim(), where });
    if (end >= t.length) break;
    const back = t.indexOf(" ", Math.max(end - overlap, i + 1));
    i = back > i && back < end ? back + 1 : end;
  }
  return out;
}
export const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
export function topK(query, vectors, k = 4) {
  return vectors.map((v, index) => ({ index, score: dot(query, v) })).sort((a, b) => b.score - a.score).slice(0, k);
}
