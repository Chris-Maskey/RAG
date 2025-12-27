"use client";

import { AppSidebar } from "@/components/app-sidebar";
import { ChatInput } from "@/components/chat-input";
import { ChatMessage, Message } from "@/components/chat-message";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import {
  useQueryPdf,
  useRunPolling,
  useUploadPdf,
  useUploadPdfPath,
} from "@/hooks/use-rag-mutations";
import type { QueryPdfOutput } from "@repo/inngest-types";
import { useEffect, useRef, useState } from "react";

interface Document {
  id: string;
  name: string;
  status: "indexed" | "processing";
  addedAt: Date;
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [uploadRunId, setUploadRunId] = useState<string | null>(null);
  const [queryRunId, setQueryRunId] = useState<string | null>(null);
  const [currentLoadingMsgId, setCurrentLoadingMsgId] = useState<string | null>(
    null
  );
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const uploadPdf = useUploadPdf();
  const uploadPdfPath = useUploadPdfPath();
  const queryPdf = useQueryPdf();

  // Poll for upload completion
  const uploadPolling = useRunPolling(uploadRunId, !!uploadRunId);

  // Poll for query completion
  const queryPolling = useRunPolling(queryRunId, !!queryRunId);

  // Handle upload completion
  useEffect(() => {
    if (uploadPolling.data?.status === "Completed") {
      setDocuments((prev) =>
        prev.map((doc) =>
          doc.status === "processing" ? { ...doc, status: "indexed" } : doc
        )
      );
      setUploadRunId(null); // Stop polling
    }
  }, [uploadPolling.data]);

  // Handle query completion
  useEffect(() => {
    if (queryPolling.data?.status === "Completed" && currentLoadingMsgId) {
      const output = queryPolling.data.output as QueryPdfOutput;
      if (output?.answer) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === currentLoadingMsgId
              ? {
                  ...msg,
                  content: output.answer,
                  sources: output.sources,
                  isLoading: false,
                }
              : msg
          )
        );
        setQueryRunId(null); // Stop polling
        setCurrentLoadingMsgId(null);
      }
    }
  }, [queryPolling.data, currentLoadingMsgId]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector(
        "[data-radix-scroll-area-viewport]"
      );
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages]);

  const handleUpload = async (
    file: File | null,
    pdfPath: string,
    sourceId?: string
  ) => {
    try {
      let runId: string | undefined;

      if (file) {
        // Upload actual file
        const result = await uploadPdf.mutateAsync({ file, sourceId });
        runId = result.run_ids?.[0];
        pdfPath = result.filename; // Use filename for display
      } else if (pdfPath) {
        // Use manual path input
        const result = await uploadPdfPath.mutateAsync({ pdfPath, sourceId });
        runId = result.ids?.[0];
      }

      // Add document to the list with processing status
      const docName = file ? file.name : pdfPath.split("/").pop() || pdfPath;
      const newDoc: Document = {
        id: sourceId || docName,
        name: docName,
        status: "processing",
        addedAt: new Date(),
      };
      setDocuments((prev) => [newDoc, ...prev]);

      // Start polling for upload completion
      if (runId) {
        setUploadRunId(runId);
      }
    } catch (error) {
      console.error("Failed to trigger upload:", error);
      alert("Failed to trigger upload: " + error);
    }
  };

  const handleSendMessage = async (question: string) => {
    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: question,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);

    // Add loading assistant message
    const loadingMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: "assistant",
      content: "",
      timestamp: new Date(),
      isLoading: true,
    };
    setMessages((prev) => [...prev, loadingMessage]);
    setCurrentLoadingMsgId(loadingMessage.id);

    try {
      const result = await queryPdf.mutateAsync({
        question,
        topK: 5,
      });

      // Start polling for query result
      if (result.ids?.[0]) {
        setQueryRunId(result.ids[0]);
      }
    } catch (error) {
      console.error("Failed to send query:", error);
      // Remove loading message and show error
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === loadingMessage.id
            ? {
                ...msg,
                content:
                  "Sorry, I encountered an error processing your question.",
                isLoading: false,
              }
            : msg
        )
      );
      setCurrentLoadingMsgId(null);
    }
  };

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full bg-background">
        {/* Sidebar */}
        <AppSidebar
          onUpload={handleUpload}
          uploading={uploadPdf.isPending || uploadPdfPath.isPending}
          documents={documents}
        />

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <div className="border-b bg-card/50 backdrop-blur-sm p-4">
            <div className="container max-w-3xl mx-auto">
              <div className="flex items-center gap-3">
                <SidebarTrigger />
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <svg
                    className="h-6 w-6 text-primary"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                    />
                  </svg>
                </div>
                <div>
                  <h1 className="text-lg font-semibold">AI Assistant</h1>
                  <p className="text-xs text-muted-foreground">
                    {documents.filter((d) => d.status === "indexed").length} RAG
                    Active
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Messages Area */}
          <ScrollArea ref={scrollAreaRef} className="flex-1">
            <div className="container max-w-3xl mx-auto p-6">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full min-h-100 text-center">
                  <div className="rounded-full bg-primary/10 p-6 mb-4">
                    <svg
                      className="h-12 w-12 text-primary"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                      />
                    </svg>
                  </div>
                  <h2 className="text-2xl font-semibold mb-2">
                    Hello! I&apos;m ready to answer questions about your
                    knowledge base.
                  </h2>
                  <p className="text-muted-foreground max-w-md">
                    {documents.length === 0
                      ? "Upload a PDF document to get started, then ask me anything about it."
                      : "Ask me anything about your indexed documents."}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((message) => (
                    <ChatMessage key={message.id} message={message} />
                  ))}
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Input Area */}
          <ChatInput
            onSubmit={handleSendMessage}
            disabled={
              documents.filter((d) => d.status === "indexed").length === 0
            }
            placeholder={
              documents.filter((d) => d.status === "indexed").length === 0
                ? "Upload a document first to start asking questions..."
                : "Ask a question about your documents..."
            }
          />
        </div>
      </div>
    </SidebarProvider>
  );
}
