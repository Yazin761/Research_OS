import { getToken, clearToken } from "@/lib/auth";
import type { ChatResponse, Document, UploadResponse } from "@/types/document";
import type { GraphData } from "@/types/graph";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getToken();
  const headers = new Headers(options?.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (options?.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (response.status === 401) {
    clearToken();
  }
  if (!response.ok) {
    const detail = await response.text();
    throw new ApiError(detail || `Request failed: ${response.status}`, response.status);
  }
  return response.json() as Promise<T>;
}

export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface Analytics {
  document_count: number;
  ready_document_count: number;
  query_count: number;
  top_topics: string[];
}

export interface GraphShare {
  token: string;
  public_url: string;
  expires_at: string | null;
}

export async function register(email: string, password: string): Promise<User> {
  return request<User>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function login(email: string, password: string): Promise<TokenResponse> {
  const body = new URLSearchParams();
  body.set("username", email);
  body.set("password", password);
  const response = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new ApiError(detail || "Login failed", response.status);
  }
  return response.json() as Promise<TokenResponse>;
}

export async function getMe(): Promise<User> {
  return request<User>("/api/auth/me");
}

export async function listDocuments(): Promise<Document[]> {
  return request<Document[]>("/api/documents");
}

export async function uploadDocument(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  return request<UploadResponse>("/api/documents/upload", {
    method: "POST",
    body: formData,
  });
}

export async function ingestUrl(url: string): Promise<UploadResponse> {
  return request<UploadResponse>("/api/documents/ingest-url", {
    method: "POST",
    body: JSON.stringify({ url }),
  });
}

export async function sendChat(
  message: string,
  documentIds: string[] = []
): Promise<ChatResponse> {
  return request<ChatResponse>("/api/chat", {
    method: "POST",
    body: JSON.stringify({ message, document_ids: documentIds }),
  });
}

export async function fetchGraphData(): Promise<GraphData> {
  return request<GraphData>("/api/graph");
}

export async function fetchPublicGraph(token: string): Promise<GraphData> {
  const response = await fetch(`${API_URL}/api/graph/public/${token}`);
  if (!response.ok) {
    throw new ApiError(await response.text(), response.status);
  }
  return response.json() as Promise<GraphData>;
}

export async function fetchAnalytics(): Promise<Analytics> {
  return request<Analytics>("/api/analytics");
}

export async function createGraphShare(): Promise<GraphShare> {
  return request<GraphShare>("/api/graph/share", { method: "POST" });
}
