import io
import re
from dataclasses import dataclass
from urllib.parse import urlparse

import httpx
from bs4 import BeautifulSoup
from pypdf import PdfReader


@dataclass
class TextChunk:
    index: int
    content: str
    token_count: int


def estimate_tokens(text: str) -> int:
    return max(1, len(text.split()))


def split_text(text: str, chunk_size: int = 600, overlap: int = 100) -> list[str]:
    text = re.sub(r"\s+", " ", text).strip()
    if not text:
        return []

    words = text.split()
    if len(words) <= chunk_size:
        return [text]

    chunks: list[str] = []
    start = 0
    while start < len(words):
        end = min(start + chunk_size, len(words))
        chunk_words = words[start:end]
        chunks.append(" ".join(chunk_words))
        if end >= len(words):
            break
        start = max(0, end - overlap)
    return chunks


def extract_pdf_text(file_bytes: bytes) -> str:
    reader = PdfReader(io.BytesIO(file_bytes))
    pages = []
    for page in reader.pages:
        page_text = page.extract_text() or ""
        pages.append(page_text)
    return "\n".join(pages).strip()


def chunk_pdf(file_bytes: bytes, chunk_size: int = 600, overlap: int = 100) -> list[TextChunk]:
    text = extract_pdf_text(file_bytes)
    return chunk_text(text, chunk_size=chunk_size, overlap=overlap)


def chunk_text(text: str, chunk_size: int = 600, overlap: int = 100) -> list[TextChunk]:
    if not text or not text.strip():
        raise ValueError("No extractable text found")

    raw_chunks = split_text(text, chunk_size=chunk_size, overlap=overlap)
    return [
        TextChunk(index=index, content=content, token_count=estimate_tokens(content))
        for index, content in enumerate(raw_chunks)
    ]


def fetch_url_text(url: str, timeout: float = 30.0) -> tuple[str, str]:
    """Fetch a URL and return (title, plain text)."""
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https"):
        raise ValueError("URL must use http or https")

    with httpx.Client(follow_redirects=True, timeout=timeout) as client:
        response = client.get(url, headers={"User-Agent": "ResearchOS/1.0 (+https://github.com/research-os)"})
        response.raise_for_status()

    content_type = response.headers.get("content-type", "")
    if "html" not in content_type.lower() and "<html" not in response.text[:500].lower():
        raise ValueError("URL did not return HTML content")

    soup = BeautifulSoup(response.text, "html.parser")
    for tag in soup(["script", "style", "nav", "footer", "header", "noscript"]):
        tag.decompose()

    title = (soup.title.string or "").strip() if soup.title else url
    text = soup.get_text(separator="\n", strip=True)
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    if len(text) < 100:
        raise ValueError("Page contained too little readable text")
    return title or url, text


def chunk_url(url: str, chunk_size: int = 600, overlap: int = 100) -> tuple[str, list[TextChunk]]:
    title, text = fetch_url_text(url)
    return title, chunk_text(text, chunk_size=chunk_size, overlap=overlap)
