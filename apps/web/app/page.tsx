"use client";

import { inngest } from "@/lib/inngest";
import { FormEvent, useState } from "react";

export default function Home() {
  const [pdfPath, setPdfPath] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    setUploadLoading(true);
    try {
      await inngest.send({
        name: "rag/inngest_pdf",
        data: {
          pdf_path: pdfPath,
          source_id: sourceId || undefined,
        },
      });
      alert("PDF upload triggered! Processing in background...");
      setPdfPath("");
      setSourceId("");
    } catch (error) {
      alert("Failed to trigger upload: " + error);
    } finally {
      setUploadLoading(false);
    }
  };

  const handleQuery = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAnswer("");
    setSources([]);
    try {
      await inngest.send({
        name: "rag/query_pdf_ai",
        data: {
          question,
          top_k: 5,
        },
      });
      alert("Query triggered! Check Inngest dashboard for results...");
      // Note: In a real app, you'd want to implement webhooks or polling
      // to get the results back from Inngest
    } catch (error) {
      alert("Failed to trigger query: " + error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-8 pb-20 gap-16 sm:p-20 font-[family-name:var(--font-geist-sans)]">
      <main className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold mb-8">RAG Document Search</h1>

        {/* Upload Section */}
        <section className="mb-12 p-6 border rounded-lg">
          <h2 className="text-2xl font-semibold mb-4">Upload PDF</h2>
          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <label
                htmlFor="pdfPath"
                className="block text-sm font-medium mb-2"
              >
                PDF Path
              </label>
              <input
                id="pdfPath"
                type="text"
                value={pdfPath}
                onChange={(e) => setPdfPath(e.target.value)}
                placeholder="/path/to/document.pdf"
                className="w-full px-3 py-2 border rounded-md"
                required
              />
            </div>
            <div>
              <label
                htmlFor="sourceId"
                className="block text-sm font-medium mb-2"
              >
                Source ID (optional)
              </label>
              <input
                id="sourceId"
                type="text"
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
                placeholder="my-document"
                className="w-full px-3 py-2 border rounded-md"
              />
            </div>
            <button
              type="submit"
              disabled={uploadLoading}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {uploadLoading ? "Uploading..." : "Upload PDF"}
            </button>
          </form>
        </section>

        {/* Query Section */}
        <section className="p-6 border rounded-lg">
          <h2 className="text-2xl font-semibold mb-4">Ask a Question</h2>
          <form onSubmit={handleQuery} className="space-y-4">
            <div>
              <label
                htmlFor="question"
                className="block text-sm font-medium mb-2"
              >
                Question
              </label>
              <textarea
                id="question"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="What is this document about?"
                className="w-full px-3 py-2 border rounded-md h-24"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
            >
              {loading ? "Querying..." : "Ask Question"}
            </button>
          </form>

          {answer && (
            <div className="mt-6 p-4 bg-gray-50 rounded-md">
              <h3 className="font-semibold mb-2">Answer:</h3>
              <p className="mb-4">{answer}</p>
              {sources.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Sources:</h4>
                  <ul className="list-disc list-inside">
                    {sources.map((source, i) => (
                      <li key={i}>{source}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>

        <div className="mt-8 p-4 bg-yellow-50 border border-yellow-200 rounded-md">
          <p className="text-sm text-yellow-800">
            <strong>Note:</strong> This demo sends events to Inngest. To see
            results, you&apos;ll need to implement webhooks or polling. Check
            the Inngest dashboard to monitor function executions.
          </p>
        </div>
      </main>
    </div>
  );
}
