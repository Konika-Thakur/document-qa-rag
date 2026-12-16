import { chunkText, topK } from "./core.js";
const $ = (id) => document.getElementById(id), status = (t, bad) => { $("status").textContent = t; $("status").className = bad ? "err" : "note"; };
const CDN = "https://cdn.jsdelivr.net/npm/";
let chunks = [], vectors = [], seq = 0, busy = false;
const waiting = new Map();
const worker = new Worker("worker.js", { type: "module" });
worker.onmessage = ({ data: m }) => {
  if (m.type === "progress") status(`Downloading the model: ${Math.round(m.pct)}% of ${m.file}`);
  else if (m.type === "count") status(`Reading passages: ${m.done} of ${m.total}`);
  else { const w = waiting.get(m.id); waiting.delete(m.id); m.type === "done" ? w.ok(m.out) : w.no(new Error(m.message)); }
};
worker.onerror = () => { waiting.forEach((w) => w.no(new Error("The model could not start. Check your connection and reload."))); waiting.clear(); };
const call = (msg) => new Promise((ok, no) => { const id = ++seq; waiting.set(id, { ok, no }); worker.postMessage({ id, ...msg }); });

async function readFile(f) {
  const ext = f.name.split(".").pop().toLowerCase(), buf = await f.arrayBuffer(), pages = [];
  if (ext === "pdf") {
    const pdf = await import(CDN + "pdfjs-dist@4.10.38/build/pdf.min.mjs");
    pdf.GlobalWorkerOptions.workerSrc = CDN + "pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";
    const d = await pdf.getDocument({ data: buf }).promise;
    for (let i = 1; i <= d.numPages; i++) pages.push([`Page ${i}`, (await (await d.getPage(i)).getTextContent()).items.map((x) => x.str).join(" ")]);
  } else if (ext === "pptx") {
    const { default: JSZip } = await import(CDN + "jszip@3.10.1/+esm");
    const z = await JSZip.loadAsync(buf), num = (n) => +n.match(/(\d+)\.xml$/)[1];
    for (const n of Object.keys(z.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => num(a) - num(b))) {
      const x = new DOMParser().parseFromString(await z.files[n].async("string"), "application/xml");
      pages.push([`Slide ${num(n)}`, [...x.getElementsByTagName("a:t")].map((t) => t.textContent).join(" ")]);
    }
  } else if (ext === "xlsx") {
    const X = await import("https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs"), wb = X.read(buf);
    for (const s of wb.SheetNames) pages.push([`Sheet ${s}`, X.utils.sheet_to_json(wb.Sheets[s]).map((r) => Object.entries(r).map(([k, v]) => `${k}: ${v}`).join(", ")).join(". ")]);
  } else if (ext === "txt" || ext === "md") pages.push(["Text", new TextDecoder().decode(buf)]);
  else throw new Error("Please choose a PDF, PPTX, XLSX, TXT or MD file.");
  return pages;
}
const lock = (b) => { busy = b; $("ask").disabled = b || !vectors.length; $("sample").disabled = $("file").disabled = b; };
async function index(name, pages) {
  chunks = pages.flatMap(([w, t]) => chunkText(t, w)); vectors = []; $("out").hidden = true;
  if (!chunks.length) throw new Error("No text was found. The file may be a scanned image.");
  if (chunks.length > 600) { chunks = chunks.slice(0, 600); }
  vectors = await call({ op: "embed", texts: chunks.map((c) => c.text) });
  status(`${name} is ready. ${chunks.length} passages${chunks.length === 600 ? " (only the first 600 are used)" : ""}. Ask a question.`);
}
const guard = async (fn) => { if (busy) return; lock(true); try { await fn(); } catch (e) { status(e.message, true); } lock(false); };
$("file").onchange = () => { const f = $("file").files[0]; if (f) guard(async () => { status("Reading " + f.name); await index(f.name, await readFile(f)); }); };
$("sample").onclick = () => guard(async () => { await index("The sample document", [["Text", await (await fetch("sample.txt")).text()]]); $("q").value = "How many days do customers have to return a product?"; });
$("form").onsubmit = (e) => { e.preventDefault(); const q = $("q").value.trim(); if (!q || !vectors.length) return; guard(async () => {
  status("Searching");
  const [v] = await call({ op: "embed", texts: ["Represent this sentence for searching relevant passages: " + q] });
  const hits = topK(v, vectors), ans = await call({ op: "qa", question: q, contexts: hits.map((h) => chunks[h.index].text) });
  const best = ans.map((a, i) => ({ score: a?.score || 0, answer: (a?.answer || "").trim(), i })).sort((a, b) => b.score - a.score)[0];
  const weak = !best.answer || best.score < 0.2 || hits[0].score < 0.45;
  $("answer").textContent = weak ? "The document does not seem to answer this" : best.answer;
  $("conf").textContent = weak ? "The passages below are the closest matches." : `From ${chunks[hits[best.i].index].where}. Model confidence ${Math.round(best.score * 100)}%.`;
  $("sources").replaceChildren(...hits.map((h, i) => {
    const d = document.createElement("div"), b = document.createElement("b"), c = chunks[h.index], at = !weak && i === best.i ? c.text.indexOf(best.answer) : -1;
    d.className = "src"; b.textContent = `${c.where}, similarity ${h.score.toFixed(2)}`; d.append(b);
    if (at < 0) d.append(c.text); else { const m = document.createElement("mark"); m.textContent = best.answer; d.append(c.text.slice(0, at), m, c.text.slice(at + best.answer.length)); }
    return d; }));
  $("out").hidden = false; status("Done. Ask another question.");
}); };
