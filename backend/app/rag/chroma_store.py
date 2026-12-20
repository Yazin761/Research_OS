import httpx

from app.core.config import get_settings

COLLECTION_NAME = "research_os_chunks"
TENANT = "default_tenant"
DATABASE = "default_database"
_collection_id: str | None = None


def _base_url() -> str:
    return get_settings().chroma_url


def _client() -> httpx.Client:
    return httpx.Client(base_url=_base_url(), timeout=30.0)


def _collections_path() -> str:
    return f"/api/v2/tenants/{TENANT}/databases/{DATABASE}/collections"


def _collection_path(collection_id: str, suffix: str = "") -> str:
    base = f"{_collections_path()}/{collection_id}"
    return f"{base}/{suffix}" if suffix else base


def _get_or_create_collection_id() -> str:
    global _collection_id
    if _collection_id:
        return _collection_id

    with _client() as client:
        response = client.post(
            _collections_path(),
            json={
                "name": COLLECTION_NAME,
                "metadata": {"hnsw:space": "cosine"},
                "get_or_create": True,
            },
        )
        response.raise_for_status()
        _collection_id = response.json()["id"]
        return _collection_id


def upsert_chunks(
    chroma_ids: list[str],
    embeddings: list[list[float]],
    documents: list[str],
    metadatas: list[dict],
) -> None:
    if not chroma_ids:
        return

    collection_id = _get_or_create_collection_id()
    with _client() as client:
        response = client.post(
            _collection_path(collection_id, "upsert"),
            json={
                "ids": chroma_ids,
                "embeddings": embeddings,
                "documents": documents,
                "metadatas": metadatas,
            },
        )
        response.raise_for_status()


def delete_by_document(document_id: str) -> None:
    collection_id = _get_or_create_collection_id()
    with _client() as client:
        response = client.post(
            _collection_path(collection_id, "delete"),
            json={"where": {"document_id": document_id}},
        )
        if response.status_code not in (200, 404):
            response.raise_for_status()


def query_similar(
    query_embedding: list[float],
    top_k: int,
    document_ids: list[str] | None = None,
    user_id: str | None = None,
) -> dict:
    collection_id = _get_or_create_collection_id()
    payload: dict = {
        "query_embeddings": [query_embedding],
        "n_results": top_k,
        "include": ["documents", "metadatas", "distances"],
    }
    filters: list[dict] = []
    if user_id:
        filters.append({"user_id": user_id})
    if document_ids:
        filters.append({"document_id": {"$in": document_ids}})
    if len(filters) == 1:
        payload["where"] = filters[0]
    elif len(filters) > 1:
        payload["where"] = {"$and": filters}

    with _client() as client:
        response = client.post(
            _collection_path(collection_id, "query"),
            json=payload,
        )
        response.raise_for_status()
        return response.json()
