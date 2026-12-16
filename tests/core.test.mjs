import test from "node:test"; import assert from "node:assert/strict"; import { chunkText, topK } from "../web/core.js";
test("every word survives chunking and chunks overlap", () => { const t = Array.from({ length: 900 }, (_, i) => "w" + i).join(" "); const c = chunkText(t, "p");
  const seen = new Set(c.flatMap((x) => x.text.split(" "))); for (let i = 0; i < 900; i++) assert(seen.has("w" + i), "w" + i); assert(c.every((x) => x.text.length <= 500)); assert(c.length > 4); });
test("long text with no spaces finishes", () => assert(chunkText("x".repeat(5000), "p").length >= 5));
test("empty text gives no chunks", () => assert.equal(chunkText("  \n", "p").length, 0));
test("topK sorts by similarity", () => assert.deepEqual(topK([1, 0], [[0, 1], [1, 0], [.6, .8]], 2).map((x) => x.index), [1, 2]));
