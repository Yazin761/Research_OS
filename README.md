# AI Personal Research OS

A full-stack agentic AI application that transforms how you manage knowledge. Instead of having PDFs, bookmarks, and notes scattered across folders, this system ingests all your content, understands it semantically, connects related ideas automatically, and lets you have a natural conversation with your entire knowledge base — all visualized as a living, interactive knowledge graph.

---

## Table of Contents

- [The Problem It Solves](#the-problem-it-solves)
- [What Makes It Stand Out](#what-makes-it-stand-out)
- [Four AI Agents](#four-ai-agents)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Development Phases](#development-phases)
  - [Phase 1 — RAG MVP (Weeks 1–2)](#phase-1--rag-mvp-weeks-12)
  - [Phase 2 — Multi-Agent Orchestration (Weeks 3–4)](#phase-2--multi-agent-orchestration-weeks-34)
  - [Phase 3 — Knowledge Graph (Weeks 5–6)](#phase-3--knowledge-graph-weeks-56)
  - [Phase 4 — Polish & Launch (Weeks 7–8)](#phase-4--polish--launch-weeks-78)
- [Infrastructure](#infrastructure)
- [Environment Variables](#environment-variables)
- [Getting Started](#getting-started)
- [API Reference (Phase 1)](#api-reference-phase-1)
- [Testing](#testing)
- [Why This Project Gets You Noticed](#why-this-project-gets-you-noticed)

---

## The Problem It Solves

Researchers, students, developers, and knowledge workers drown in information. They save hundreds of PDFs and articles but never revisit them. Important connections between ideas get missed. Existing tools like Notion are just storage — they don't think.

This project builds the **thinking layer** on top of your knowledge.

---

## What Makes It Stand Out

Most AI portfolio projects are just chatbots wrapped around a PDF. This is different because:

- **Four specialized AI agents** work autonomously in the background — ingesting, organizing, synthesizing, and monitoring your knowledge base continuously.
- A **D3 force-directed knowledge graph** visually shows semantic relationships between documents in real time.
- A **live agent activity feed** makes the AI feel alive during demos.
- A **proactive insight engine** surfaces connections you never asked for — making it feel genuinely intelligent, not just reactive.

---

## Four AI Agents

| Agent | Role | Key Actions |
|-------|------|-------------|
| **Ingestion Agent** | Accepts PDFs, URLs, and text notes | Chunks content, generates OpenAI embeddings, extracts metadata |
| **Organizer Agent** | Builds the knowledge graph | Uses GPT-4o to cluster topics and draw semantic edges between related documents |
| **Insight Agent** | Answers questions and synthesizes | Produces cited answers across your collection; proactively generates summaries when it spots related clusters |
| **Monitor Agent** | Watches the knowledge base | Triggers background re-indexing on new uploads; sends weekly digest emails |

Agents are orchestrated via **LangGraph** as a state machine (introduced in Phase 2).

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, D3.js |
| **Backend** | FastAPI, LangGraph (Phase 2+) |
| **LLM** | OpenAI GPT-4o (reasoning across all agents) |
| **Embeddings** | OpenAI `text-embedding-3-small` |
| **Vector DB** | ChromaDB (semantic search / RAG) |
| **Relational DB** | PostgreSQL via Supabase (document metadata, graph edges, users) |
| **Queue & Pub/Sub** | Redis (background jobs + real-time agent feed, Phase 2+) |
| **Infra** | Docker, Docker Compose, Nginx (production) |
| **Testing** | pytest (backend), manual E2E |

---

## Architecture

### High-level data flow

```mermaid
flowchart TB
  subgraph client [Frontend - Next.js]
    Upload[DropZone]
    Chat[ChatWindow]
    Graph[KnowledgeGraph]
    Feed[AgentFeed]
  end

  subgraph api [Backend - FastAPI]
    DocRoute["/documents"]
    ChatRoute["/chat"]
    GraphRoute["/graph"]
    AgentRoute["/agents WS"]
  end

  subgraph agents [LangGraph Agents - Phase 2+]
    Ingest[IngestionAgent]
    Organize[OrganizerAgent]
    Insight[InsightAgent]
    Monitor[MonitorAgent]
  end

  subgraph rag [RAG Pipeline]
    Chunker[chunker]
    Embedder[embedder]
    Retriever[retriever]
  end

  subgraph storage [Storage]
    PG[(Supabase Postgres)]
    Chroma[(ChromaDB)]
    Redis[(Redis)]
  end

  Upload --> DocRoute
  Chat --> ChatRoute
  Graph --> GraphRoute
  Feed --> AgentRoute

  DocRoute --> Ingest
  ChatRoute --> Insight
  Ingest --> Chunker --> Embedder --> Chroma
  Insight --> Retriever --> Chroma
  Retriever --> PG
  Organize --> PG
  Monitor --> Redis
  AgentRoute --> Redis
```

### Phase 1 simplified flow

In Phase 1, agents are not yet wired. Ingestion and chat run through a direct RAG pipeline:

```
PDF Upload → chunker → embedder → ChromaDB
                                    ↓
User Question → retriever → GPT-4o → cited answer
                     ↑
              Supabase (metadata + chunk text)
```

---

## Project Structure

```
Research_OS/
├── backend/
│   ├── app/
│   │   ├── main.py                     # FastAPI entry point + CORS
│   │   ├── core/
│   │   │   ├── config.py               # Environment settings
│   │   │   ├── database.py             # SQLAlchemy + Supabase
│   │   │   ├── redis.py                # Redis pub/sub (Phase 2+)
│   │   │   └── openai_client.py        # GPT-4o + embeddings client
│   │   ├── agents/                     # LangGraph agents (Phase 2+)
│   │   │   ├── ingestion_agent.py
│   │   │   ├── organizer_agent.py
│   │   │   ├── insight_agent.py
│   │   │   ├── monitor_agent.py
│   │   │   └── graph.py                # LangGraph state machine
│   │   ├── rag/
│   │   │   ├── chunker.py              # PDF text extract + split
│   │   │   ├── embedder.py             # text-embedding-3-small
│   │   │   ├── chroma_store.py         # ChromaDB client
│   │   │   └── retriever.py            # Semantic search
│   │   ├── models/
│   │   │   ├── document.py             # Document + chunk schemas
│   │   │   ├── graph_edge.py           # Knowledge graph edges (Phase 3)
│   │   │   └── user.py                 # Auth model (Phase 4)
│   │   ├── api/routes/
│   │   │   ├── documents.py            # Upload + list documents
│   │   │   ├── chat.py                 # RAG chat with citations
│   │   │   ├── graph.py                # Graph data endpoint (Phase 3)
│   │   │   └── agents.py               # Agent feed WebSocket (Phase 2)
│   │   └── tasks/                      # Background jobs (Phase 2+)
│   │       ├── queue.py                # Redis job queue
│   │       ├── worker.py               # Task consumer
│   │       └── digest.py               # Weekly email agent (Phase 4)
│   ├── tests/
│   │   ├── test_ingestion.py
│   │   ├── test_retriever.py
│   │   └── test_agents.py
│   ├── requirements.txt
│   └── Dockerfile
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── (auth)/                 # Phase 4
│   │   │   │   ├── login/page.tsx
│   │   │   │   └── register/page.tsx
│   │   │   └── dashboard/
│   │   │       ├── layout.tsx
│   │   │       ├── page.tsx            # Overview dashboard
│   │   │       ├── documents/page.tsx  # Doc library
│   │   │       ├── chat/page.tsx       # RAG chat interface
│   │   │       ├── graph/page.tsx      # Knowledge graph (Phase 3)
│   │   │       └── feed/page.tsx       # Agent activity feed (Phase 2)
│   │   ├── components/
│   │   │   ├── upload/DropZone.tsx
│   │   │   ├── chat/
│   │   │   │   ├── ChatWindow.tsx
│   │   │   │   ├── MessageBubble.tsx
│   │   │   │   └── SourceCard.tsx
│   │   │   ├── graph/                  # Phase 3
│   │   │   │   ├── KnowledgeGraph.tsx
│   │   │   │   ├── GraphNode.tsx
│   │   │   │   └── GraphSidebar.tsx
│   │   │   └── agents/                 # Phase 2
│   │   │       ├── AgentFeed.tsx
│   │   │       └── AgentStatus.tsx
│   │   ├── lib/
│   │   │   ├── api.ts                  # REST API client
│   │   │   ├── websocket.ts            # Agent feed socket (Phase 2)
│   │   │   └── d3-graph.ts             # D3 graph helpers (Phase 3)
│   │   ├── hooks/
│   │   │   ├── useChat.ts
│   │   │   ├── useGraph.ts
│   │   │   └── useAgentFeed.ts
│   │   └── types/
│   │       ├── document.ts
│   │       ├── graph.ts
│   │       └── agent.ts
│   ├── package.json
│   ├── tailwind.config.ts
│   └── next.config.ts
│
├── infra/
│   ├── docker-compose.yml              # ChromaDB (+ Redis in Phase 2)
│   └── nginx.conf                      # Reverse proxy (production)
│
├── postgres/
│   └── init.sql                        # Database schema
│
├── .env.example
└── README.md
```

---

## Development Phases

The project is built across **4 two-week phases**. Each phase delivers a demoable increment.

---

### Phase 1 — RAG MVP (Weeks 1–2)

**Goal:** A working RAG pipeline with chat and citations.

#### What you build

| Component | Details |
|-----------|---------|
| PDF upload | Drag-and-drop via `DropZone`; extract text with `pypdf` |
| Chunking | Split into ~500–800 token chunks with overlap |
| Embeddings | `text-embedding-3-small` stored in ChromaDB |
| Metadata | Document and chunk records in Supabase Postgres |
| Chat | GPT-4o answers with numbered source citations |
| Frontend | Documents page + chat page on Next.js dashboard |

#### API endpoints

- `POST /api/documents/upload` — multipart PDF upload
- `GET /api/documents` — list all documents with status
- `POST /api/chat` — query with optional `document_ids` filter
- `GET /health` — liveness check

#### Database tables

```sql
-- documents
id, title, source_type, file_name, status, chunk_count, created_at

-- chunks
id, document_id, chunk_index, content, chroma_id, token_count
```

#### Infrastructure (Phase 1)

- **Supabase Postgres** — document metadata (cloud, no local container)
- **ChromaDB** — local Docker container on port `8001`
- **No Redis, no agents, no auth** — single implicit workspace

#### Success criteria

- [ ] Upload a PDF and see it listed as `ready` with a chunk count
- [ ] Ask a question and receive a GPT-4o answer with citations tied to real chunks
- [ ] ChromaDB vectors persist across container restarts (Docker volume)
- [ ] Document metadata survives independently in Supabase

#### Build order

1. Scaffold monorepo (`backend/`, `frontend/`, `infra/`)
2. Apply Supabase schema + SQLAlchemy models
3. Start ChromaDB container; implement `chroma_store` + `embedder`
4. Implement `chunker` + document upload route (end-to-end ingest)
5. Implement `retriever` + chat route with citation response
6. Build frontend documents + chat pages
7. Smoke tests + manual E2E verification

---

### Phase 2 — Multi-Agent Orchestration (Weeks 3–4)

**Goal:** Replace inline RAG logic with four LangGraph agents and a live activity feed.

#### What you build

| Component | Details |
|-----------|---------|
| LangGraph state machine | `agents/graph.py` orchestrates agent transitions |
| Ingestion Agent | Handles PDF/URL chunking, embedding, metadata extraction |
| Organizer Agent | GPT-4o clusters topics; writes semantic edges to Postgres |
| Insight Agent | RAG Q&A with citations; proactive cluster summaries |
| Monitor Agent | Watches for new uploads; triggers re-indexing |
| Redis queue | `tasks/queue.py` + `tasks/worker.py` for async background jobs |
| Redis pub/sub | Real-time agent events pushed to frontend |
| Agent feed UI | `AgentFeed.tsx` + `useAgentFeed.ts` WebSocket hook |
| API | `GET /api/agents/feed` (WebSocket) + `GET /api/agents/status` |

#### Architecture change

```
Upload → Redis queue → Worker → IngestionAgent
                                    ↓
                              OrganizerAgent (async)
                                    ↓
                              MonitorAgent (watches + publishes events)
                                    ↓
                              Redis pub/sub → AgentFeed (frontend)
```

#### Success criteria

- [ ] Upload triggers background ingestion without blocking the UI
- [ ] Live feed shows agent actions in real time (e.g. "OrganizerAgent: found 3 topic clusters")
- [ ] Organizer agent writes semantic edges between related documents
- [ ] Insight agent proactively surfaces a summary when a cluster forms

---

### Phase 3 — Knowledge Graph (Weeks 5–6)

**Goal:** Build the portfolio centrepiece — an interactive D3 force-directed knowledge graph.

#### What you build

| Component | Details |
|-----------|---------|
| Graph data model | `graph_edge.py` — `source_id`, `target_id`, `relationship`, `weight` |
| Graph API | `GET /api/graph` — returns nodes (documents/topics) + edges |
| D3 visualization | `KnowledgeGraph.tsx` — force-directed layout |
| Graph interactions | Click node → `GraphSidebar` with doc summary + related docs |
| Graph helpers | `d3-graph.ts` — simulation setup, zoom, drag |
| `useGraph.ts` | Hook for fetching and updating graph state |

#### Graph node types

- **Document nodes** — one per uploaded PDF/article
- **Topic nodes** — clusters created by Organizer Agent
- **Edges** — semantic similarity or topical relationship (weighted)

#### Success criteria

- [ ] Graph renders all documents as interactive nodes
- [ ] Edges reflect semantic relationships computed by Organizer Agent
- [ ] Clicking a node opens a sidebar with document details and related nodes
- [ ] Graph updates when new documents are ingested (live or on refresh)

---

### Phase 4 — Polish & Launch (Weeks 7–8)

**Goal:** Production-ready product with auth, web crawling, analytics, and a shareable public graph.

#### What you build

| Component | Details |
|-----------|---------|
| Authentication | Login/register pages; JWT or Supabase Auth; per-user collections |
| URL ingestion | Web crawler for articles and blog posts (Ingestion Agent extension) |
| Weekly digest | `tasks/digest.py` — Monitor Agent sends email summaries |
| Analytics | Dashboard stats: doc count, query count, top topics |
| Public graph link | Shareable read-only graph view for portfolio demos |
| Production deploy | Docker Compose full stack + Nginx reverse proxy |
| Nginx config | `infra/nginx.conf` — routes `/api` to FastAPI, `/` to Next.js |

#### Success criteria

- [ ] Users can register, log in, and see only their own documents
- [ ] Paste a URL and have it ingested alongside PDFs
- [ ] Weekly digest email summarizes new content and insights
- [ ] Public graph link works without authentication for demo sharing
- [ ] Full stack runs via `docker-compose up`

---

## Infrastructure

### Development setup (Phase 1)

| Service | How to run | Port |
|---------|-----------|------|
| Supabase Postgres | Cloud (existing project) | 5432 |
| ChromaDB | `docker compose -f infra/docker-compose.yml up` | 8001 |
| FastAPI backend | `uvicorn app.main:app --reload` | 8000 |
| Next.js frontend | `npm run dev` | 3000 |

### Phase 2+ additions

| Service | Purpose | Port |
|---------|---------|------|
| Redis | Job queue + pub/sub | 6379 |
| Nginx | Reverse proxy (production) | 80/443 |

### `infra/docker-compose.yml` (Phase 1)

```yaml
services:
  chroma:
    image: chromadb/chroma:latest
    ports:
      - "8001:8000"
    volumes:
      - chroma_data:/chroma/chroma

volumes:
  chroma_data:
```

---

## Environment Variables

Copy `.env.example` to `.env` and fill in your values. **Never commit real API keys.**

### Backend (`.env`)

| Variable | Description | Example |
|----------|-------------|---------|
| `OPENAI_API_KEY` | OpenAI API key | `sk-...` |
| `DATABASE_URL` | Supabase Postgres connection string | `postgresql://...` |
| `CHROMA_HOST` | ChromaDB host | `localhost` |
| `CHROMA_PORT` | ChromaDB port | `8001` |
| `CORS_ORIGINS` | Allowed frontend origins | `http://localhost:3000` |

### Frontend (`frontend/.env.local`)

| Variable | Description | Example |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | FastAPI base URL | `http://localhost:8000` |

### Phase 2+ additions

| Variable | Description |
|----------|-------------|
| `REDIS_URL` | Redis connection string |
| `SMTP_HOST` / `SMTP_USER` / `SMTP_PASS` | Email for weekly digest (Phase 4) |
| `JWT_SECRET` | Auth token signing key (Phase 4) |

---

## Getting Started

### Prerequisites

- Python 3.11+
- Node.js 18+
- Docker Desktop
- OpenAI API key
- Supabase project (free tier works)

### 1. Clone and configure

```bash
git clone <your-repo-url>
cd Research_OS
cp .env.example .env
# Edit .env with your OPENAI_API_KEY and DATABASE_URL
```

### 2. Set up the database

Open the Supabase SQL editor and run the contents of `postgres/init.sql`.

### 3. Start ChromaDB

```bash
docker compose -f infra/docker-compose.yml up -d
```

### 4. Start the backend

```bash
cd backend
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS/Linux
source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 5. Start the frontend

```bash
cd frontend
npm install
cp .env.example .env.local   # set NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev
```

### 6. Verify

1. Open `http://localhost:3000/dashboard/documents`
2. Upload a PDF
3. Wait for status to show `ready`
4. Go to `http://localhost:3000/dashboard/chat`
5. Ask a question about the uploaded document
6. Confirm the answer includes numbered citations with source excerpts

---

## API Reference (Phase 1)

### `POST /api/documents/upload`

Upload a PDF file for ingestion.

**Request:** `multipart/form-data` with `file` field (PDF).

**Response:**
```json
{
  "id": "uuid",
  "title": "My Research Paper",
  "chunk_count": 42,
  "status": "ready"
}
```

### `GET /api/documents`

List all uploaded documents.

**Response:**
```json
[
  {
    "id": "uuid",
    "title": "My Research Paper",
    "source_type": "pdf",
    "status": "ready",
    "chunk_count": 42,
    "created_at": "2026-05-13T12:00:00Z"
  }
]
```

### `POST /api/chat`

Ask a question against your knowledge base.

**Request:**
```json
{
  "message": "What are the main findings?",
  "document_ids": []
}
```

**Response:**
```json
{
  "answer": "The main findings are ... [1] and ... [2]",
  "sources": [
    {
      "index": 1,
      "document_id": "uuid",
      "title": "My Research Paper",
      "excerpt": "relevant chunk text...",
      "chunk_id": "uuid"
    }
  ]
}
```

### `GET /health`

```json
{ "status": "ok" }
```

---

## Testing

### Backend (pytest)

```bash
cd backend
pytest tests/ -v
```

| Test file | What it covers |
|-----------|---------------|
| `test_ingestion.py` | PDF upload → chunk rows created in DB |
| `test_retriever.py` | Top-k retrieval ordering with mocked embedder |
| `test_agents.py` | Agent state transitions (Phase 2+) |

### Manual E2E checklist (Phase 1)

- [ ] Upload a PDF → document appears with `processing` then `ready` status
- [ ] Document list shows correct title and chunk count
- [ ] Chat question returns a relevant answer
- [ ] Citations reference actual uploaded content
- [ ] Restarting ChromaDB container does not lose vectors
- [ ] Backend `/health` returns `ok`

---

## Why This Project Gets You Noticed

It demonstrates **RAG, multi-agent orchestration, real-time systems, vector databases, and a production-grade frontend** — all in one project.

- The **knowledge graph visualization** is an immediate conversation starter in interviews.
- The **live agent feed** shows architectural thinking beyond simple API calls.
- The end result is something people actually want to use — you can launch it, get real users, and talk about real-world feedback.

---

## License

MIT
