/**
 * Event payload for ingesting a PDF document
 */
export interface IngestPdfInput {
  pdf_path: string;
  source_id?: string;
}

/**
 * Result of PDF ingestion
 */
export interface IngestPdfOutput {
  inngested: number;
}

/**
 * Event payload for querying documents with AI
 */
export interface QueryPdfInput {
  question: string;
  top_k?: number;
}

/**
 * Result of AI query
 */
export interface QueryPdfOutput {
  answer: string;
  sources: string[];
  num_contexts: number;
}

/**
 * Status of an Inngest function run
 */
export type InngestRunStatus =
  | "Running"
  | "Completed"
  | "Failed"
  | "Cancelled"
  | "error";

/**
 * Response from the Inngest run status endpoint
 */
export interface InngestRunResponse {
  run_id: string;
  status: InngestRunStatus;
  output?: QueryPdfOutput | IngestPdfOutput;
  ended_at?: string;
  error?: string;
}

/**
 * Inngest event types for the RAG system
 */
export interface InngestEvents {
  "rag/inngest_pdf": {
    data: IngestPdfInput;
  };
  "rag/query_pdf_ai": {
    data: QueryPdfInput;
  };
}
