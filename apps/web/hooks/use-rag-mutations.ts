"use client";

import { inngest } from "@/lib/inngest";
import type { InngestRunResponse } from "@repo/inngest-types";
import { useMutation, useQuery } from "@tanstack/react-query";

// Fetch run status from polling endpoint
async function fetchRunStatus(runId: string): Promise<InngestRunResponse> {
  const response = await fetch(
    `http://localhost:8000/api/inngest/runs/${runId}`
  );
  if (!response.ok) {
    throw new Error("Failed to fetch run status");
  }
  return response.json();
}

// Hook to poll for run status
export function useRunPolling(runId: string | null, enabled: boolean = true) {
  return useQuery({
    queryKey: ["inngest-run", runId],
    queryFn: () => fetchRunStatus(runId!),
    enabled: enabled && !!runId,
    refetchInterval: (query) => {
      // Stop polling if completed or error
      const data = query.state.data;
      if (data?.status === "Completed" || data?.status === "error") {
        return false;
      }
      return 2000; // Poll every 2 seconds
    },
    refetchIntervalInBackground: true,
  });
}

// Mutation for uploading files
export function useUploadPdf() {
  return useMutation({
    mutationFn: async ({
      file,
      sourceId,
    }: {
      file: File;
      sourceId?: string;
    }) => {
      const formData = new FormData();
      formData.append("file", file);
      if (sourceId) {
        formData.append("source_id", sourceId);
      }

      const response = await fetch("http://localhost:8000/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.error || "Upload failed");
      }

      return data;
    },
  });
}

// Mutation for manual path uploads
export function useUploadPdfPath() {
  return useMutation({
    mutationFn: async ({
      pdfPath,
      sourceId,
    }: {
      pdfPath: string;
      sourceId?: string;
    }) => {
      const result = await inngest.send({
        name: "rag/inngest_pdf",
        data: {
          pdf_path: pdfPath,
          source_id: sourceId || undefined,
        },
      });
      return result;
    },
  });
}

// Mutation for querying PDFs
export function useQueryPdf() {
  return useMutation({
    mutationFn: async ({
      question,
      topK = 5,
    }: {
      question: string;
      topK?: number;
    }) => {
      const result = await inngest.send({
        name: "rag/query_pdf_ai",
        data: {
          question,
          top_k: topK,
        },
      });
      return result;
    },
  });
}
