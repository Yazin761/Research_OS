"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Globe, Link2 } from "lucide-react";
import { DropZone } from "@/components/upload/DropZone";
import { PageHeader } from "@/components/ui/PageHeader";
import { ingestUrl, listDocuments, uploadDocument } from "@/lib/api";
import type { Document } from "@/types/document";

function StatusBadge({ status }: { status: Document["status"] }) {
  const styles = {
    processing: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
    ready: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
    failed: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  }[status];

  return <span className={`rounded-full px-2 py-1 text-xs font-medium ${styles}`}>{status}</span>;
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [uploading, setUploading] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const docs = await listDocuments();
    setDocuments(docs);
  }, []);

  useEffect(() => {
    refresh().catch(() => setDocuments([]));
    const interval = setInterval(() => {
      refresh().catch(() => {});
    }, 5000);
    return () => clearInterval(interval);
  }, [refresh]);

  async function handleUpload(file: File) {
    setUploading(true);
    setError(null);
    try {
      await uploadDocument(file);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleUrlSubmit(e: FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setUploading(true);
    setError(null);
    try {
      await ingestUrl(url.trim());
      setUrl("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "URL ingestion failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Document library"
        subtitle="Upload PDFs or paste article URLs. The Ingestion Agent processes everything in the background."
        badge="Ingest"
      />

      <div className="animate-fade-in-up" style={{ animationDelay: "80ms" }}>
        <DropZone onUpload={handleUpload} disabled={uploading} />
      </div>

      <section
        className="animate-fade-in-up glass-card p-6"
        style={{ animationDelay: "160ms" }}
      >
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
          <Globe className="h-4 w-4 text-cyan-600" />
          Ingest from the web
        </div>
        <form onSubmit={handleUrlSubmit} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Link2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="url"
              placeholder="https://example.com/article"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={uploading}
              className="input-field pl-10"
            />
          </div>
          <button
            type="submit"
            disabled={uploading || !url.trim()}
            className="btn-primary shrink-0"
          >
            Ingest URL
          </button>
        </form>
      </section>

      {uploading && (
        <p className="animate-pulse text-sm text-indigo-600 dark:text-indigo-400">
          Queued for processing — watch the Agent Feed for live updates…
        </p>
      )}
      {error && (
        <p className="rounded-lg bg-red-500/10 px-4 py-2 text-sm text-red-600">{error}</p>
      )}

      <section className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
          Your library ({documents.length})
        </h3>
        {documents.length === 0 ? (
          <div className="glass-card p-8 text-center text-sm text-slate-500">
            No documents yet — upload your first PDF above.
          </div>
        ) : (
          <ul className="space-y-2">
            {documents.map((doc, i) => (
              <li
                key={doc.id}
                className="animate-fade-in-up glass-card flex items-center justify-between gap-4 px-5 py-4"
                style={{ animationDelay: `${200 + i * 50}ms` }}
              >
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{doc.title}</p>
                  <p className="text-sm text-slate-500">
                    {doc.source_type} · {doc.chunk_count} chunks
                  </p>
                </div>
                <StatusBadge status={doc.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
