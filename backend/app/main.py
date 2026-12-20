from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import agents, analytics, auth, chat, documents, graph
from app.core.config import get_settings
from app.core.database import Base, engine
from app.models import document  # noqa: F401
from app.models import graph_edge  # noqa: F401
from app.models import graph_share  # noqa: F401
from app.models import query_log  # noqa: F401
from app.models import user  # noqa: F401

settings = get_settings()

app = FastAPI(title="AI Personal Research OS", version="0.4.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(documents.router)
app.include_router(chat.router)
app.include_router(agents.router)
app.include_router(graph.router)
app.include_router(analytics.router)



@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)


@app.get("/health")
def health():
    return {"status": "ok", "version": "0.4.0"}
