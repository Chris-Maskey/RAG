"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { FormEvent, useCallback, useRef, useState } from "react";

interface Document {
  id: string;
  name: string;
  status: "indexed" | "processing";
  addedAt: Date;
}

interface SidebarProps {
  onUpload: (
    file: File | null,
    pdfPath: string,
    sourceId?: string
  ) => Promise<void>;
  uploading: boolean;
  documents: Document[];
}

export function Sidebar({ onUpload, uploading, documents }: SidebarProps) {
  const [pdfPath, setPdfPath] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [fileName, setFileName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pdfPath && !selectedFile) return;

    await onUpload(selectedFile, pdfPath, sourceId || undefined);
    setPdfPath("");
    setSourceId("");
    setFileName("");
    setSelectedFile(null);
  };

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        setFileName(file.name);
        setSelectedFile(file);
        setPdfPath(""); // Clear manual path when file is selected
      }
    },
    []
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file && file.type === "application/pdf") {
      setFileName(file.name);
      setSelectedFile(file);
      setPdfPath(""); // Clear manual path when file is dropped
    }
  }, []);

  const handleThumbnailClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  return (
    <div className="w-80 border-r bg-card/30 backdrop-blur-sm flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold">Upload Knowledge</h2>
        <p className="text-xs text-muted-foreground mt-1">
          Add PDFs to your knowledge base
        </p>
      </div>

      {/* Upload Form */}
      <div className="p-4 space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label className="text-xs font-medium mb-2 block">PDF File</Label>
            <Input
              type="file"
              accept="application/pdf"
              className="hidden"
              ref={fileInputRef}
              onChange={handleFileChange}
            />

            {!fileName ? (
              <div
                onClick={handleThumbnailClick}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                  "flex flex-col items-center justify-center gap-2 h-32 cursor-pointer rounded-lg border-2 border-dashed transition-all duration-200",
                  isDragging
                    ? "border-primary bg-primary/5 scale-[1.02]"
                    : "border-muted-foreground/25 bg-muted/30 hover:bg-muted/50 hover:border-muted-foreground/40"
                )}
              >
                <svg
                  className="h-6 w-6 text-muted-foreground"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
                <p className="text-xs text-muted-foreground text-center px-2">
                  Click or drag PDF here
                </p>
              </div>
            ) : (
              <div className="flex items-center gap-2 p-3 rounded-lg border bg-muted/30">
                <svg
                  className="h-5 w-5 text-primary shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" />
                </svg>
                <p className="text-xs font-medium truncate flex-1">
                  {fileName}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => {
                    setFileName("");
                    setPdfPath("");
                    setSelectedFile(null);
                  }}
                >
                  <svg
                    className="h-3 w-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="pdfPath" className="text-xs">
              PDF Path (for local files)
            </Label>
            <Input
              id="pdfPath"
              type="text"
              value={pdfPath}
              onChange={(e) => setPdfPath(e.target.value)}
              placeholder="/absolute/path/to/document.pdf"
              className="h-8 text-xs"
              disabled={!!selectedFile}
            />
            {selectedFile && (
              <p className="text-xs text-muted-foreground">
                Clear the file above to use manual path
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="sourceId" className="text-xs">
              Source ID (optional)
            </Label>
            <Input
              id="sourceId"
              type="text"
              value={sourceId}
              onChange={(e) => setSourceId(e.target.value)}
              placeholder="my-document"
              className="h-8 text-xs"
            />
          </div>

          <Button
            type="submit"
            disabled={uploading || (!pdfPath && !selectedFile)}
            className="w-full h-9"
            size="sm"
          >
            {uploading ? (
              <>
                <svg
                  className="mr-2 h-3 w-3 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                  />
                </svg>
                Uploading...
              </>
            ) : (
              <>
                <svg
                  className="mr-2 h-3 w-3"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Add New
              </>
            )}
          </Button>
        </form>
      </div>

      <Separator />

      {/* Knowledge Base List */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="p-4 pb-2">
          <h3 className="text-sm font-semibold">Knowledge Base</h3>
        </div>
        <ScrollArea className="flex-1 px-4">
          <div className="space-y-2 pb-4">
            {documents.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">
                No documents yet
              </p>
            ) : (
              documents.map((doc) => (
                <div
                  key={doc.id}
                  className="p-3 rounded-lg border bg-card hover:bg-accent/5 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 flex-1 min-w-0">
                      <svg
                        className="h-4 w-4 text-primary shrink-0 mt-0.5"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" />
                      </svg>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">
                          {doc.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {doc.addedAt.toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant={
                        doc.status === "indexed" ? "secondary" : "outline"
                      }
                      className="shrink-0 text-xs h-5"
                    >
                      {doc.status}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
