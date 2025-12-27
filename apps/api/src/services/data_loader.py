from google import genai
from llama_index.core.text_splitter import SentenceSplitter
from llama_index.readers.file import PDFReader

from src.config.settings import settings

client = genai.Client()

splitter = SentenceSplitter(
    chunk_size=settings.chunk_size,
    chunk_overlap=settings.chunk_overlap
)


def load_and_chunk_pdf(path: str):
    docs = PDFReader().load_data(file=path)
    texts = [doc.text for doc in docs if getattr(doc, 'text', None)]
    chunks = []
    for text in texts:
        chunks.extend(splitter.split_text(text))
    return chunks


def embed_texts(texts: list[str]):
    response = client.models.embed_content(
        model=settings.embed_model,
        contents=texts
    )
    return [embedding.values for embedding in response.embeddings]
