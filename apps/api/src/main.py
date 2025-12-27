import logging
import uuid
from pathlib import Path

import inngest
import inngest.fast_api
from fastapi import FastAPI, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from inngest.experimental import ai

from src.config.settings import settings
from src.models.types import RAGChunkAndSrc, RAGSearchResult, RAGUpsertPayload
from src.services.data_loader import embed_texts, load_and_chunk_pdf
from src.services.vector_db import QdrantStorage

# In-memory storage for Inngest run results (for local development)
run_results: dict[str, dict] = {}

inngest_client = inngest.Inngest(
    app_id=settings.inngest_app_id,
    logger=logging.getLogger("uvicorn"),
    is_production=settings.inngest_is_production,
    serializer=inngest.PydanticSerializer()
)


@inngest_client.create_function(
    fn_id="RAG: Inngest PDF",
    trigger=inngest.TriggerEvent(event="rag/inngest_pdf")
)
async def rag_inngest_pdf(ctx: inngest.Context):
    def _load(ctx: inngest.Context) -> RAGChunkAndSrc:
        pdf_path = ctx.event.data.get("pdf_path", "")
        source_id = ctx.event.data.get("source_id", pdf_path)
        chunks = load_and_chunk_pdf(pdf_path)
        return RAGChunkAndSrc(chuncks=chunks, source_id=source_id)

    def _upsert(chunks_and_src: RAGChunkAndSrc) -> RAGUpsertPayload:
        chunks = chunks_and_src.chuncks
        source_id = chunks_and_src.source_id
        vectors = embed_texts(chunks)
        ids = [str(uuid.uuid5(uuid.NAMESPACE_URL,
                   f"{source_id}-{i}")) for i in range(len(chunks))]
        payloads = [{"source": source_id, "text": chunks[i]}
                    for i in range(len(chunks))]
        QdrantStorage().upsert(ids, vectors, payloads)
        return RAGUpsertPayload(inngested=len(chunks))

    chunks_and_src = await ctx.step.run("load-and-chunk", lambda: _load(ctx), output_type=RAGChunkAndSrc)
    inngested = await ctx.step.run("embed-and-upsert", lambda: _upsert(chunks_and_src), output_type=RAGUpsertPayload)

    result = inngested.model_dump()
    # Store result in memory for polling endpoint
    run_results[ctx.run_id] = {
        "status": "Completed",
        "output": result,
        "ended_at": None
    }
    return result


@inngest_client.create_function(
    fn_id="RAG: Query PDF",
    trigger=inngest.TriggerEvent(event="rag/query_pdf_ai")
)
async def rag_query_pdf_ai(ctx: inngest.Context):
    def _search(question: str, top_k: int):
        query_vector = embed_texts([question])[0]
        store = QdrantStorage()
        found = store.search(query_vector, top_k=top_k)
        return RAGSearchResult(contexts=found["contexts"], sources=found["sources"])

    question = ctx.event.data.get("question", "")
    top_k = ctx.event.data.get("top_k", 5)

    found = await ctx.step.run("search", lambda: _search(question, top_k), output_type=RAGSearchResult)

    context_block = "\n\n".join(f"- {context}" for context in found.contexts)

    user_content = (
        "Use the following context to answer the question.\n\n"
        f"Context:\n{context_block}\n\n"
        f"Question: {question}\n"
        "Answer concisely using the context above."
    )

    adapter = ai.openai.Adapter(
        auth_key=settings.gemini_api_key,
        model=settings.llm_model,
        base_url="https://generativelanguage.googleapis.com/v1beta/openai/"
    )

    response = await ctx.step.ai.infer(
        "llm-response",
        adapter=adapter,
        body={
            "max_tokens": settings.llm_max_tokens,
            "temperature": settings.llm_temperature,
            "messages": [
                {"role": "system",
                    "content": "You answer questions using only the provided context."},
                {"role": "user", "content": user_content}
            ]
        }
    )

    answer = response["choices"][0]["message"]["content"].strip()
    result = {"answer": answer, "sources": found.sources,
              "num_contexts": len(found.contexts)}

    # Store result in memory for polling endpoint
    run_results[ctx.run_id] = {
        "status": "Completed",
        "output": result,
        "ended_at": None
    }
    return result


fast_api_app = FastAPI()

# Add CORS middleware
fast_api_app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Endpoint to get Inngest run status and results


@fast_api_app.get("/api/inngest/runs/{run_id}")
async def get_run_status(run_id: str):
    """Get the status and output of an Inngest function run from in-memory storage"""
    if run_id in run_results:
        return {"run_id": run_id, **run_results[run_id]}
    else:
        # Run is still in progress or doesn't exist
        return {
            "run_id": run_id,
            "status": "Running",
            "output": None,
            "ended_at": None
        }


# File upload endpoint
@fast_api_app.post("/api/upload")
async def upload_pdf(
    file: UploadFile = File(...),
    source_id: str | None = Form(None)
):
    """Upload a PDF file and trigger Inngest processing"""
    try:
        # Validate file type
        if not file.filename or not file.filename.endswith('.pdf'):
            return {"error": "Only PDF files are allowed"}

        # Create uploads directory if it doesn't exist
        uploads_dir = Path("uploads")
        uploads_dir.mkdir(exist_ok=True)

        # Save file temporarily
        file_path = uploads_dir / file.filename
        with open(file_path, "wb") as f:
            content = await file.read()
            f.write(content)

        # Trigger Inngest function
        result = await inngest_client.send(
            inngest.Event(
                name="rag/inngest_pdf",
                data={
                    "pdf_path": str(file_path),
                    "source_id": source_id or file.filename
                }
            )
        )

        return {
            "success": True,
            "filename": file.filename,
            "run_ids": result.ids if hasattr(result, 'ids') else []
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

inngest.fast_api.serve(
    fast_api_app,
    inngest_client,
    [rag_inngest_pdf, rag_query_pdf_ai],
)
