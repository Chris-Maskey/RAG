"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

interface Document {
  id: string;
  name: string;
  status: "indexed" | "processing";
  addedAt: Date;
}

interface AppSidebarProps {
  onUpload: (
    file: File | null,
    pdfPath: string,
    sourceId?: string
  ) => Promise<void>;
  uploading: boolean;
  documents: Document[];
}

const uploadFormSchema = z.object({
  pdfPath: z.string().optional(),
  sourceId: z.string().optional(),
});

type UploadFormValues = z.infer<typeof uploadFormSchema>;

export function AppSidebar({
  onUpload,
  uploading,
  documents,
}: AppSidebarProps) {
  const [fileName, setFileName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<UploadFormValues>({
    resolver: zodResolver(uploadFormSchema),
    defaultValues: {
      pdfPath: "",
      sourceId: "",
    },
  });

  const pdfPathValue = form.watch("pdfPath");

  const handleSubmit = async (data: UploadFormValues) => {
    if (!data.pdfPath && !selectedFile) return;

    await onUpload(
      selectedFile,
      data.pdfPath || "",
      data.sourceId || undefined
    );
    form.reset();
    setFileName("");
    setSelectedFile(null);
  };

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        setFileName(file.name);
        setSelectedFile(file);
        form.setValue("pdfPath", ""); // Clear manual path when file is selected
      }
    },
    [form]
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

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const file = e.dataTransfer.files?.[0];
      if (file && file.type === "application/pdf") {
        setFileName(file.name);
        setSelectedFile(file);
        form.setValue("pdfPath", ""); // Clear manual path when file is dropped
      }
    },
    [form]
  );

  const handleThumbnailClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  return (
    <Sidebar>
      <SidebarHeader className="border-b p-4">
        <h2 className="text-lg font-semibold">Upload Knowledge</h2>
        <p className="text-xs text-muted-foreground mt-1">
          Add PDFs to your knowledge base
        </p>
      </SidebarHeader>

      <SidebarContent>
        {/* Upload Form */}
        <SidebarGroup>
          <SidebarGroupLabel>Upload PDF</SidebarGroupLabel>
          <SidebarGroupContent className="px-4 space-y-4">
            <form
              onSubmit={form.handleSubmit(handleSubmit)}
              className="space-y-4"
            >
              <div>
                <Label className="text-xs font-medium mb-2 block">
                  PDF File
                </Label>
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
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">{fileName}</p>
                      <p className="text-xs text-muted-foreground">PDF file</p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFileName("");
                        setSelectedFile(null);
                      }}
                      className="h-6 w-6 p-0 hover:bg-destructive/10 hover:text-destructive"
                    >
                      ×
                    </Button>
                  </div>
                )}
              </div>

              <div className="relative flex items-center gap-2">
                <Separator className="flex-1" />
                <span className="text-xs text-muted-foreground">OR</span>
                <Separator className="flex-1" />
              </div>

              <div>
                <Label htmlFor="pdfPath" className="text-xs font-medium">
                  PDF Path (optional)
                </Label>
                <Input
                  id="pdfPath"
                  placeholder="/path/to/document.pdf"
                  className="mt-1.5 text-sm"
                  disabled={!!fileName || uploading}
                  {...form.register("pdfPath")}
                />
              </div>

              <div>
                <Label htmlFor="sourceId" className="text-xs font-medium">
                  Source ID (optional)
                </Label>
                <Input
                  id="sourceId"
                  placeholder="custom-id"
                  className="mt-1.5 text-sm"
                  disabled={uploading}
                  {...form.register("sourceId")}
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={(!pdfPathValue && !selectedFile) || uploading}
              >
                {uploading ? (
                  <>
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4"
                      xmlns="http://www.w3.org/2000/svg"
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
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Uploading...
                  </>
                ) : (
                  <>
                    <svg
                      className="h-4 w-4 mr-2"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                      />
                    </svg>
                    Upload PDF
                  </>
                )}
              </Button>
            </form>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Documents List */}
        <SidebarGroup className="flex-1">
          <SidebarGroupLabel>Documents ({documents.length})</SidebarGroupLabel>
          <SidebarGroupContent>
            <ScrollArea className="h-[calc(100vh-500px)]">
              <div className="px-4 space-y-2">
                {documents.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <svg
                      className="h-12 w-12 mx-auto mb-2 opacity-20"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    <p className="text-xs">No documents yet</p>
                  </div>
                ) : (
                  documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                    >
                      <div className="h-8 w-8 shrink-0 rounded bg-primary/10 flex items-center justify-center">
                        <svg
                          className="h-4 w-4 text-primary"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" />
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-medium truncate">
                          {doc.name}
                        </h4>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge
                            variant={
                              doc.status === "indexed" ? "default" : "secondary"
                            }
                            className="text-xs h-5"
                          >
                            {doc.status === "indexed" ? (
                              <>
                                <svg
                                  className="h-3 w-3 mr-1"
                                  fill="currentColor"
                                  viewBox="0 0 20 20"
                                >
                                  <path
                                    fillRule="evenodd"
                                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                                    clipRule="evenodd"
                                  />
                                </svg>
                                Indexed
                              </>
                            ) : (
                              <>
                                <svg
                                  className="animate-spin h-3 w-3 mr-1"
                                  xmlns="http://www.w3.org/2000/svg"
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
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                  />
                                </svg>
                                Processing
                              </>
                            )}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {doc.addedAt.toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t p-4">
        <div className="text-xs text-muted-foreground">
          <span className="font-medium">
            {documents.filter((d) => d.status === "indexed").length}
          </span>{" "}
          of {documents.length} documents indexed
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
