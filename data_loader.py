
from dotenv import load_dotenv
from google import genai
from llama_index.core.text_splitter import SentenceSplitter
from llama_index.readers.file import PDFReader

load_dotenv()

client = genai.Client()

EMBED_MODEL = "gemini-embedding-001"
EMBED_DIM = 3072

splitter = SentenceSplitter(chunk_size=1000, chunk_overlap=200)


def load_and_chunk_pdf(path: str):
    docs = PDFReader().load_data(file=path)
    texts = [doc.text for doc in docs if getattr(doc, 'text', None)]
    chunks = []
    for text in texts:
        chunks.extend(splitter.split_text(text))
    return chunks


def embed_texts(texts: list[str]):
    response = client.models.embed_content(
        model=EMBED_MODEL,
        contents=texts
    )
    return [embedding.values for embedding in response.embeddings]
