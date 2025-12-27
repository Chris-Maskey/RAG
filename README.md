# RAG Monorepo

A Turborepo monorepo combining a Next.js frontend with a Python FastAPI + Inngest backend for RAG (Retrieval-Augmented Generation) document search.

## Structure

```
rag-monorepo/
├── apps/
│   ├── web/          # Next.js frontend
│   └── api/          # Python FastAPI + Inngest backend
├── packages/
│   └── inngest-types/ # Shared TypeScript event types
```

## Prerequisites

- Node.js 20+
- Python 3.12+
- pnpm 9+
- Docker (for Qdrant vector database)

## Setup

### 1. Install Node.js dependencies

```bash
pnpm install
```

### 2. Setup Python environment

```bash
cd apps/api

# Create virtual environment
python -m venv .venv

# Activate virtual environment
source .venv/bin/activate  # On macOS/Linux
# or
.venv\Scripts\activate     # On Windows

# Install Python dependencies
pip install -e .
```

### 3. Configure environment variables

```bash
# Copy environment files
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env

# Edit apps/api/.env and add your API keys
```

### 4. Start Qdrant vector database

```bash
docker compose up -d
```

## Development

Run all services in development mode:

```bash
pnpm dev
```

This will start:
- Next.js frontend on http://localhost:3000
- Python API on http://localhost:8000
- TypeScript type compilation in watch mode

### Run services individually

```bash
# Next.js only
cd apps/web
pnpm dev

# Python API only (ensure .venv is activated)
cd apps/api
source .venv/bin/activate
pnpm dev

# Build shared types
cd packages/inngest-types
pnpm build
```

## Using the Application

1. **Start Qdrant**: `docker compose up -d`
2. **Upload a PDF**: Enter the file path and optional source ID, then click "Upload PDF"
3. **Query documents**: Ask questions about your uploaded documents
4. **Monitor Inngest**: Check the Inngest Dev Server dashboard to see function executions

## Inngest Development

To run the Inngest Dev Server for local development:

```bash
npx inngest-cli@latest dev
```

Then navigate to http://localhost:8288 to see the Inngest dashboard.

## Project Structure Details

### `apps/api/`
Python FastAPI application with Inngest functions for:
- PDF document ingestion and chunking
- Vector embedding with Google Gemini
- AI-powered document search

### `apps/web/`
Next.js application with:
- Document upload interface
- Search interface with AI responses
- Inngest event triggering

### `packages/inngest-types/`
Shared TypeScript type definitions for Inngest events, ensuring type safety between frontend and backend.

## Technologies

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS
- **Backend**: FastAPI, Inngest, Python 3.12+
- **Vector DB**: Qdrant
- **Embeddings**: Google Gemini
- **LLM**: Google Gemini 2.5 Flash
- **Monorepo**: Turborepo, pnpm workspaces
