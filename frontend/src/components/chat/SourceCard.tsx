import type { SourceCitation } from "@/types/document";

interface SourceCardProps {
  source: SourceCitation;
}

export function SourceCard({ source }: SourceCardProps) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-700 dark:bg-zinc-900/50">
      <div className="flex items-center gap-2 text-sm font-medium">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200">
          {source.index}
        </span>
        <span>{source.title}</span>
      </div>
      <p className="mt-2 line-clamp-3 text-sm text-zinc-600 dark:text-zinc-400">{source.excerpt}</p>
    </div>
  );
}
