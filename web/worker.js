import { env, pipeline } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1";
env.allowLocalModels = false;
const models = {};
const load = (task, name) => (models[name] ??= pipeline(task, name, {
  dtype: "q8",
  progress_callback: (p) => p.status === "progress" && postMessage({ type: "progress", name, file: p.file, pct: p.progress }),
}));
onmessage = async ({ data: { id, op, texts, question, contexts } }) => {
  try {
    let out;
    if (op === "embed") {
      const m = await load("feature-extraction", "Xenova/bge-small-en-v1.5");
      out = [];
      for (let i = 0; i < texts.length; i += 8) {
        out.push(...(await m(texts.slice(i, i + 8), { pooling: "cls", normalize: true })).tolist());
        postMessage({ type: "count", done: Math.min(i + 8, texts.length), total: texts.length });
      }
    } else {
      const m = await load("question-answering", "onnx-community/roberta-base-squad2-ONNX");
      out = [];
      for (const c of contexts) { const r = await m(question, c); out.push(Array.isArray(r) ? r[0] : r); }
    }
    postMessage({ type: "done", id, out });
  } catch (e) { postMessage({ type: "fail", id, message: e?.message || String(e) }); }
};
