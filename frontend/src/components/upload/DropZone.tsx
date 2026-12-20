"use client";

import { useCallback, useRef, useState } from "react";
import { FileUp, Upload } from "lucide-react";

interface DropZoneProps {
  onUpload: (file: File) => Promise<void>;
  disabled?: boolean;
}

export function DropZone({ onUpload, disabled = false }: DropZoneProps) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File | undefined) => {
      if (!file || disabled) return;
      if (!file.name.toLowerCase().endsWith(".pdf")) {
        alert("Only PDF files are supported.");
        return;
      }
      await onUpload(file);
    },
    [disabled, onUpload]
  );

  return (
    <div
      className={`glass-card group relative overflow-hidden p-12 text-center transition-all duration-300 ${
        dragging
          ? "border-indigo-500 bg-indigo-500/10 scale-[1.02]"
          : "border-dashed border-2 border-slate-300/80 dark:border-slate-600"
      } ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:border-indigo-400"}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={async (e) => {
        e.preventDefault();
        setDragging(false);
        await handleFile(e.dataTransfer.files[0]);
      }}
      onClick={() => !disabled && inputRef.current?.click()}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-violet-500/5 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        disabled={disabled}
        onChange={async (e) => {
          await handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div className="relative mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-600 transition-transform duration-300 group-hover:scale-110 dark:text-indigo-400">
        {dragging ? (
          <FileUp className="h-8 w-8 animate-bounce" />
        ) : (
          <Upload className="h-8 w-8" />
        )}
      </div>
      <p className="relative text-lg font-semibold text-slate-900 dark:text-white">
        Drop a PDF here or click to browse
      </p>
      <p className="relative mt-2 text-sm text-slate-500">
        Research papers, preprints, and lecture notes — processed by the Ingestion Agent
      </p>
    </div>
  );
}
