"use client";

import { ChatWindow } from "@/components/chat/ChatWindow";
import { PageHeader } from "@/components/ui/PageHeader";

export default function ChatPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Research chat"
        subtitle="Ask questions across your knowledge base. Every answer includes numbered citations tied to real chunks."
        badge="RAG · GPT-4o"
      />
      <div
        className="animate-fade-in-up glass-card overflow-hidden"
        style={{ animationDelay: "100ms" }}
      >
        <ChatWindow />
      </div>
    </div>
  );
}
