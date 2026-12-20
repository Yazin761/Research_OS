export type DocumentStatus = "processing" | "ready" | "failed";

export interface Document {
  id: string;
  title: string;
  source_type: string;
  file_name: string;
  status: DocumentStatus;
  chunk_count: number;
  created_at: string;
}

export interface UploadResponse {
  id: string;
  title: string;
  chunk_count: number;
  status: DocumentStatus;
}

export interface SourceCitation {
  index: number;
  document_id: string;
  title: string;
  excerpt: string;
  chunk_id: string;
}

export interface ChatResponse {
  answer: string;
  sources: SourceCitation[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceCitation[];
}
