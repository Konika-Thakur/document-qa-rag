"""Document Q&A with LlamaParse, bge-small embeddings and a Groq-hosted LLM.

Cleaned from the original Colab notebook. Needs GROQ_API_KEY and LLAMA_CLOUD_API_KEY.
Usage: python rag_groq.py report.pdf "What was the revenue in 2020?"
"""
import os
import sys

from llama_index.core import Settings, VectorStoreIndex
from llama_index.core.node_parser import SentenceSplitter
from llama_index.embeddings.huggingface import HuggingFaceEmbedding
from llama_index.llms.groq import Groq
from llama_parse import LlamaParse


def build_engine(path: str, top_k: int = 5):
    Settings.llm = Groq(model=os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile"), api_key=os.environ["GROQ_API_KEY"])
    Settings.embed_model = HuggingFaceEmbedding(model_name="BAAI/bge-small-en-v1.5")
    docs = LlamaParse(api_key=os.environ["LLAMA_CLOUD_API_KEY"], result_type="markdown").load_data(path)
    nodes = SentenceSplitter(chunk_size=1000, chunk_overlap=250).get_nodes_from_documents(docs)
    return VectorStoreIndex(nodes).as_query_engine(similarity_top_k=top_k)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    answer = build_engine(sys.argv[1]).query(sys.argv[2])
    print(answer, "\n\nSources:")
    for node in answer.source_nodes:
        print(f"- {node.score:.2f} {node.get_content()[:200]!r}")
