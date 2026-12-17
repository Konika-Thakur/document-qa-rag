# Document Q&A (RAG)

Ask questions about a PDF, PowerPoint, Excel or text file.

**[Open the live app](https://document-qa-rag-one.vercel.app)**

![Screenshot of the app](docs/screenshot.png)

## How it works

```mermaid
flowchart LR
    s0["Read the file"] --> s1
    s1["Split into passages"] --> s2
    s2["Find close passages (bge-small)"] --> s3
    s3["Pick the answer (RoBERTa)"]
```

## What is in this repo

- `web/`: the live app. It finds passages with bge-small embeddings and extracts the answer with RoBERTa (SQuAD 2.0). Both models run in the browser, so it needs no server and no API key.
- `python/`: the original approach from my Colab notebook, cleaned up. It uses LlamaParse, a vector index and an LLM on Groq, and needs your own API keys.

## Run it

```bash
npx serve web
``` Run the tests: `node --test tests/*.mjs`.

Limits: the web version copies answers from the text and does not write new ones. It reads the first 600 passages and cannot read scanned pages.
