"use client";

import React, { useRef, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  Circle,
  Copy,
  Eraser,
  FilePlus2,
  FileText,
  FileUp,
  FolderOpen,
  Highlighter,
  ImagePlus,
  LayoutTemplate,
  Loader2,
  Minus,
  PenTool,
  Search,
  Shapes,
  Square,
  Trash2,
  Type,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { PDF_TEMPLATES, type PdfTemplate } from "@/lib/templates";
import type {
  AssetItem,
  DrawToolMode,
  PdfDocumentSummary,
  PdfElement,
  SidebarTab,
} from "@/types/editor";

interface LeftSidebarProps {
  activeTab: SidebarTab | null;
  onSelectTab: (tab: SidebarTab | null) => void;
  onImportPdfFile: (file: File) => void;
  importingPdf: { current: number; total: number } | null;
  onApplyTemplate: (template: PdfTemplate) => void;
  onAddElement: (partial: Omit<PdfElement, "id">) => void;
  assets: AssetItem[];
  onUploadImageFile: (file: File) => Promise<void>;
  onSaveSignatureDataUrl: (dataUrl: string) => Promise<void>;
  onDeleteAsset: (assetId: string) => Promise<void>;
  drawMode: DrawToolMode;
  onSetDrawMode: (mode: DrawToolMode) => void;
  documents: PdfDocumentSummary[];
  activeDocId: string;
  onOpenDocument: (docId: string) => void;
  onCreateBlankDocument: () => void;
  onDuplicateDocument: (docId: string) => void;
  onDeleteDocument: (docId: string) => void;
}

const RAIL_ITEMS: {
  id: SidebarTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "upload", label: "Import", icon: FileUp },
  { id: "templates", label: "Templates", icon: LayoutTemplate },
  { id: "text", label: "Text", icon: Type },
  { id: "elements", label: "Elements", icon: Shapes },
  { id: "uploads", label: "Uploads", icon: ImagePlus },
  { id: "draw", label: "Draw/Sign", icon: PenTool },
  { id: "projects", label: "My PDFs", icon: FolderOpen },
];

export function LeftSidebar({
  activeTab,
  onSelectTab,
  onImportPdfFile,
  importingPdf,
  onApplyTemplate,
  onAddElement,
  assets,
  onUploadImageFile,
  onSaveSignatureDataUrl,
  onDeleteAsset,
  drawMode,
  onSetDrawMode,
  documents,
  activeDocId,
  onOpenDocument,
  onCreateBlankDocument,
  onDuplicateDocument,
  onDeleteDocument,
}: LeftSidebarProps) {
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const sigCanvasRef = useRef<HTMLCanvasElement>(null);

  const [dragOverPdf, setDragOverPdf] = useState(false);
  const [sigInkColor, setSigInkColor] = useState("#0F172A");
  const [isDrawingSig, setIsDrawingSig] = useState(false);
  const [hasSigStrokes, setHasSigStrokes] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [projectSearch, setProjectSearch] = useState("");

  const handlePdfDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOverPdf(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type === "application/pdf") {
      onImportPdfFile(file);
    }
  };

  // Signature pad handlers
  const startSigStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    ctx.strokeStyle = sigInkColor;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawingSig(true);
    setHasSigStrokes(true);
    canvas.setPointerCapture(e.pointerId);
  };

  const moveSigStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingSig) return;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endSigStroke = () => {
    setIsDrawingSig(false);
  };

  const clearSignaturePad = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    setHasSigStrokes(false);
  };

  const insertSignatureFromPad = async () => {
    const canvas = sigCanvasRef.current;
    if (!canvas || !hasSigStrokes) return;
    const dataUrl = canvas.toDataURL("image/png");
    await onSaveSignatureDataUrl(dataUrl);
    clearSignaturePad();
  };

  const filteredDocs = documents.filter((d) =>
    d.title.toLowerCase().includes(projectSearch.toLowerCase()),
  );

  const imageAssets = assets.filter((a) => a.kind === "image");
  const signatureAssets = assets.filter((a) => a.kind === "signature");

  return (
    <aside className="flex shrink-0 h-full z-20 select-none">
      {/* Canva-style dark icon rail */}
      <nav className="w-[72px] bg-[#18191B] text-slate-300 flex flex-col items-center py-2.5 gap-1 shrink-0">
        {RAIL_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(isActive ? null : item.id)}
              className={`w-14 py-2.5 rounded-lg flex flex-col items-center justify-center gap-1 transition-colors ${
                isActive
                  ? "bg-white/15 text-white"
                  : "hover:bg-white/8 hover:text-white text-slate-400"
              }`}>
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-medium leading-none">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Expandable drawer */}
      {activeTab && (
        <div className="w-[296px] bg-white border-r border-slate-200 flex flex-col h-full relative shadow-sm">
          <div className="h-11 px-4 border-b border-slate-100 flex items-center justify-between shrink-0">
            <h2 className="font-semibold text-sm text-slate-800 capitalize">
              {RAIL_ITEMS.find((i) => i.id === activeTab)?.label}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-slate-500"
              onClick={() => onSelectTab(null)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </div>

          <ScrollArea className="flex-1">
            <div className="p-4 space-y-4">
              {/* UPLOAD PDF TAB */}
              {activeTab === "upload" && (
                <div className="space-y-4">
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverPdf(true);
                    }}
                    onDragLeave={() => setDragOverPdf(false)}
                    onDrop={handlePdfDrop}
                    onClick={() => pdfInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                      dragOverPdf
                        ? "border-gray-500 bg-violet-50"
                        : "border-slate-300 hover:border-gray-800 hover:bg-slate-50"
                    }`}>
                    <input
                      ref={pdfInputRef}
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onImportPdfFile(file);
                        e.target.value = "";
                      }}
                    />
                    {importingPdf ? (
                      <div className="space-y-2 py-2">
                        <Loader2 className="h-8 w-8 text-violet-600 animate-spin mx-auto" />
                        <p className="text-sm font-medium text-slate-800">
                          Rendering page {importingPdf.current} of{" "}
                          {importingPdf.total}...
                        </p>
                        <p className="text-xs text-slate-500">
                          Preparing high-DPI editable pages
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="h-11 w-11 rounded-full bg-violet-100 text-violet-600 flex items-center justify-center mx-auto">
                          <FileUp className="h-5 w-5" />
                        </div>
                        <p className="text-sm font-semibold text-slate-800">
                          Drop your PDF here
                        </p>
                        <p className="text-xs text-slate-500">
                          or click to browse a .pdf file to edit, whiteout,
                          sign, reorder pages, and export
                        </p>
                        <Button
                          size="sm"
                          className="mt-2 bg-gray-500 hover:bg-gray-700 text-white">
                          Choose PDF File
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-1.5 text-xs text-slate-600">
                    <p className="font-semibold text-slate-800">
                      How PDF Editing Works
                    </p>
                    <p>
                      Every PDF page is preserved at sharp high-DPI resolution.
                      Use <strong>Whiteout</strong> to mask existing text,{" "}
                      <strong>Text</strong> to type replacements,{" "}
                      <strong>Highlighter</strong>, or{" "}
                      <strong>Draw/Sign</strong> to sign &amp; annotate.
                    </p>
                  </div>
                </div>
              )}

              {/* TEMPLATES TAB */}
              {activeTab === "templates" && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-500">
                    Start from a already made PDF layout:
                  </p>
                  <div className="grid grid-cols-1 gap-3">
                    {PDF_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => onApplyTemplate(tpl)}
                        className="group text-left rounded-xl border border-slate-200 hover:border-gray-400 hover:shadow-md transition-all p-3 bg-white">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-semibold text-xs text-slate-900 group-hover:text-gray-700">
                            {tpl.name}
                          </span>
                          <Badge
                            variant="secondary"
                            className="text-[10px]"
                            style={{
                              borderLeft: `3px solid ${tpl.accentColor}`,
                            }}>
                            {tpl.category}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          {tpl.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* TEXT TAB */}
              {activeTab === "text" && (
                <div className="space-y-3">
                  <Button
                    className="w-full justify-start h-12 text-lg font-bold bg-gray-500 hover:bg-gray-700 text-white cursor-pointer"
                    onClick={() =>
                      onAddElement({
                        type: "text",
                        x: 70,
                        y: 90,
                        width: 420,
                        height: 54,
                        text: "Add a heading",
                        fontFamily: "Inter",
                        fontSize: 30,
                        fontWeight: "bold",
                        color: "#0F172A",
                      })
                    }>
                    Add a heading
                  </Button>

                  <Button
                    variant="secondary"
                    className="w-full justify-start h-10 text-sm font-semibold cursor-pointer"
                    onClick={() =>
                      onAddElement({
                        type: "text",
                        x: 70,
                        y: 160,
                        width: 360,
                        height: 40,
                        text: "Add a subheading",
                        fontFamily: "Inter",
                        fontSize: 20,
                        fontWeight: "bold",
                        color: "#1E293B",
                      })
                    }>
                    Add a subheading
                  </Button>

                  <Button
                    variant="outline"
                    className="w-full justify-start h-9 text-xs cursor-pointer"
                    onClick={() =>
                      onAddElement({
                        type: "text",
                        x: 70,
                        y: 220,
                        width: 380,
                        height: 64,
                        text: "Add a little bit of body text. Double-click to edit.",
                        fontFamily: "Inter",
                        fontSize: 13,
                        fontWeight: "normal",
                        color: "#334155",
                      })
                    }>
                    Add a little bit of body text
                  </Button>

                  <div className="pt-2 space-y-2">
                    <div className="text-xs font-semibold text-slate-600">
                      Quick Stamps &amp; Labels
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onAddElement({
                            type: "text",
                            x: 180,
                            y: 120,
                            width: 170,
                            height: 36,
                            text: "APPROVED",
                            fontFamily: "Inter",
                            fontSize: 18,
                            fontWeight: "bold",
                            textAlign: "center",
                            color: "#15803D",
                            backgroundColor: "#DCFCE7",
                            rotation: -6,
                          })
                        }
                        className="rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-700 font-bold text-xs py-2.5 hover:bg-emerald-100 cursor-pointer">
                        APPROVED
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onAddElement({
                            type: "text",
                            x: 180,
                            y: 170,
                            width: 185,
                            height: 36,
                            text: "CONFIDENTIAL",
                            fontFamily: "Inter",
                            fontSize: 16,
                            fontWeight: "bold",
                            textAlign: "center",
                            color: "#B91C1C",
                            backgroundColor: "#FEE2E2",
                            rotation: -6,
                          })
                        }
                        className="rounded-lg border border-rose-300 bg-rose-50 text-rose-700 font-bold text-xs py-2.5 hover:bg-rose-100 cursor-pointer">
                        CONFIDENTIAL
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ELEMENTS TAB */}
              {activeTab === "elements" && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-700">
                      PDF Editing Tools
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      <Button
                        variant="outline"
                        className="justify-start gap-2.5 h-10 text-xs cursor-pointer"
                        onClick={() =>
                          onAddElement({
                            type: "whiteout",
                            x: 100,
                            y: 140,
                            width: 200,
                            height: 34,
                            fill: "#FFFFFF",
                            stroke: "transparent",
                            strokeWidth: 0,
                          })
                        }>
                        <Eraser className="h-4 w-4 text-slate-600" />
                        <div className="text-left">
                          <div className="font-semibold">
                            Whiteout Cover Box
                          </div>
                          <div className="text-[10px] text-slate-500">
                            Hide existing PDF text cleanly
                          </div>
                        </div>
                      </Button>

                      <Button
                        variant="outline"
                        className="justify-start gap-2.5 h-10 text-xs cursor-pointer"
                        onClick={() =>
                          onAddElement({
                            type: "highlight",
                            x: 100,
                            y: 190,
                            width: 220,
                            height: 22,
                            fill: "#FEF08A",
                            stroke: "transparent",
                            strokeWidth: 0,
                            opacity: 0.45,
                          })
                        }>
                        <Highlighter className="h-4 w-4 text-amber-500" />
                        <div className="text-left">
                          <div className="font-semibold">Highlight Strip</div>
                          <div className="text-[10px] text-slate-500">
                            Translucent yellow marker box
                          </div>
                        </div>
                      </Button>

                      <Button
                        variant="outline"
                        className="justify-start gap-2.5 h-10 text-xs cursor-pointer"
                        onClick={() =>
                          onAddElement({
                            type: "rect",
                            x: 100,
                            y: 230,
                            width: 200,
                            height: 26,
                            fill: "#0F172A",
                            stroke: "transparent",
                            strokeWidth: 0,
                          })
                        }>
                        <Square className="h-4 w-4 fill-slate-900 text-slate-900" />
                        <div className="text-left">
                          <div className="font-semibold">Redact Blackout</div>
                          <div className="text-[10px] text-slate-500">
                            Solid black redaction bar
                          </div>
                        </div>
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-700">
                      Shapes &amp; Lines
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        className="h-16 flex-col gap-1 text-xs cursor-pointer"
                        onClick={() =>
                          onAddElement({
                            type: "rect",
                            x: 120,
                            y: 160,
                            width: 150,
                            height: 100,
                            fill: "#EDDA5E",
                            stroke: "transparent",
                            strokeWidth: 0,
                            borderRadius: 0,
                          })
                        }>
                        <Square className="h-5 w-5 text-yellow-500" />
                        Rectangle
                      </Button>

                      <Button
                        variant="outline"
                        className="h-16 flex-col gap-1 text-xs cursor-pointer"
                        onClick={() =>
                          onAddElement({
                            type: "rect",
                            x: 120,
                            y: 160,
                            width: 160,
                            height: 90,
                            fill: "#EEF2FF",
                            stroke: "#16115E",
                            strokeWidth: 2,
                            borderRadius: 14,
                          })
                        }>
                        <Square className="h-5 w-5 text-indigo-600 rounded" />
                        Card Box
                      </Button>

                      <Button
                        variant="outline"
                        className="h-16 flex-col gap-1 text-xs cursor-pointer"
                        onClick={() =>
                          onAddElement({
                            type: "circle",
                            x: 150,
                            y: 180,
                            width: 110,
                            height: 110,
                            fill: "#06B6D4",
                            stroke: "transparent",
                            strokeWidth: 0,
                          })
                        }>
                        <Circle className="h-5 w-5 text-cyan-600" />
                        Circle
                      </Button>

                      <Button
                        variant="outline"
                        className="h-16 flex-col gap-1 text-xs cursor-pointer"
                        onClick={() =>
                          onAddElement({
                            type: "line",
                            x: 100,
                            y: 220,
                            width: 240,
                            height: 12,
                            stroke: "#0F172A",
                            strokeWidth: 3,
                          })
                        }>
                        <Minus className="h-5 w-5 text-slate-700" />
                        Line
                      </Button>

                      <Button
                        variant="outline"
                        className="h-16 flex-col gap-1 text-xs col-span-2 cursor-pointer"
                        onClick={() =>
                          onAddElement({
                            type: "arrow",
                            x: 100,
                            y: 250,
                            width: 200,
                            height: 24,
                            stroke: "#EF4444",
                            strokeWidth: 3,
                          })
                        }>
                        <ArrowRight className="h-5 w-5 text-rose-500" />
                        Callout Arrow
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* UPLOADS TAB */}
              {activeTab === "uploads" && (
                <div className="space-y-4">
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadingImage(true);
                      try {
                        await onUploadImageFile(file);
                      } finally {
                        setUploadingImage(false);
                        e.target.value = "";
                      }
                    }}
                  />
                  <Button
                    className="w-full bg-gray-500 cursor-pointer hover:bg-gray-700 text-white gap-2"
                    disabled={uploadingImage}
                    onClick={() => imageInputRef.current?.click()}>
                    {uploadingImage ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    Upload Image (PNG / JPG)
                  </Button>

                  {imageAssets.length === 0 ? (
                    <div className="text-center py-8 text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                      Uploaded images are saved to your device cookie library.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {imageAssets.map((asset) => (
                        <div
                          key={asset.assetId}
                          className="group relative rounded-lg border border-slate-200 overflow-hidden bg-slate-50 aspect-square">
                          <button
                            type="button"
                            onClick={() =>
                              onAddElement({
                                type: "image",
                                x: 100,
                                y: 140,
                                width: 200,
                                height: 150,
                                src: asset.url,
                                opacity: 1,
                              })
                            }
                            className="w-full h-full flex items-center justify-center p-1 hover:bg-slate-100">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={asset.url}
                              alt={asset.name}
                              className="max-w-full max-h-full object-contain"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteAsset(asset.assetId)}
                            className="opacity-0 group-hover:opacity-100 absolute top-1 right-1 h-6 w-6 rounded bg-white/90 text-rose-600 flex items-center justify-center shadow-sm transition-opacity"
                            title="Delete upload">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* DRAW & SIGN TAB */}
              {activeTab === "draw" && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-700">
                      Draw Directly on PDF Page
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant={drawMode === "pen" ? "default" : "outline"}
                        size="sm"
                        className="gap-1.5 text-xs cursor-pointer"
                        onClick={() =>
                          onSetDrawMode(drawMode === "pen" ? "select" : "pen")
                        }>
                        <PenTool className="h-3.5 w-3.5" />
                        {drawMode === "pen" ? "Drawing..." : "Freehand Pen"}
                      </Button>

                      <Button
                        variant={
                          drawMode === "highlighter" ? "default" : "outline"
                        }
                        size="sm"
                        className="gap-1.5 text-xs cursor-pointer"
                        onClick={() =>
                          onSetDrawMode(
                            drawMode === "highlighter"
                              ? "select"
                              : "highlighter",
                          )
                        }>
                        <Highlighter className="h-3.5 w-3.5" />
                        {drawMode === "highlighter"
                          ? "Highlighting..."
                          : "Highlighter"}
                      </Button>
                    </div>
                  </div>

                  <div className="border-t border-slate-200 pt-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Signature Pad
                      </span>
                      <div className="flex items-center gap-1.5">
                        {[
                          "#E00000",
                          "#000000",
                          "#FBEBDA",
                          "#EDDA5E",
                          "#396000",
                        ].map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setSigInkColor(c)}
                            className={`h-4 w-4 rounded-full border ${
                              sigInkColor === c
                                ? "ring-2 ring-offset-1 ring-violet-500"
                                : "border-slate-300"
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-300 bg-slate-50 overflow-hidden">
                      <canvas
                        ref={sigCanvasRef}
                        width={480}
                        height={180}
                        onPointerDown={startSigStroke}
                        onPointerMove={moveSigStroke}
                        onPointerUp={endSigStroke}
                        onPointerCancel={endSigStroke}
                        className="w-full h-28 touch-none cursor-crosshair bg-white"
                      />
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 text-xs"
                        onClick={clearSignaturePad}>
                        Clear
                      </Button>
                      <Button
                        size="sm"
                        className="flex-1 bg-gray-500 hover:bg-gray-700 text-white text-xs cursor-pointer"
                        disabled={!hasSigStrokes}
                        onClick={insertSignatureFromPad}>
                        Add Signature
                      </Button>
                    </div>
                  </div>

                  {signatureAssets.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-slate-200">
                      <div className="text-xs font-semibold text-slate-700">
                        Saved Signatures (Device)
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        {signatureAssets.map((sig) => (
                          <div
                            key={sig.assetId}
                            className="group relative rounded-lg border border-slate-200 bg-white p-2 flex items-center justify-between hover:border-violet-400">
                            <button
                              type="button"
                              onClick={() =>
                                onAddElement({
                                  type: "signature",
                                  x: 120,
                                  y: 500,
                                  width: 180,
                                  height: 68,
                                  src: sig.url,
                                  opacity: 1,
                                })
                              }
                              className="flex-1 h-11 flex items-center justify-center">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={sig.url}
                                alt="Saved signature"
                                className="max-h-10 object-contain"
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteAsset(sig.assetId)}
                              className="h-6 w-6 text-slate-400 hover:text-rose-600 flex items-center justify-center">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* MY PDFS TAB */}
              {activeTab === "projects" && (
                <div className="space-y-3">
                  <Button
                    className="w-full bg-gray-500 hover:bg-gray-700 text-white gap-2 text-xs cursor-pointer"
                    onClick={onCreateBlankDocument}>
                    <FilePlus2 className="h-4 w-4" />
                    New Blank PDF
                  </Button>

                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <Input
                      value={projectSearch}
                      onChange={(e) => setProjectSearch(e.target.value)}
                      placeholder="Search saved PDFs..."
                      className="h-8 pl-8 text-xs focus-visible:right-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                    />
                  </div>

                  <div className="space-y-2">
                    {filteredDocs.map((doc) => {
                      const isCurrent = doc.docId === activeDocId;
                      return (
                        <div
                          key={doc.docId}
                          className={`rounded-xl border p-2.5 transition-all ${
                            isCurrent
                              ? "border-violet-500 bg-violet-50/70"
                              : "border-slate-200 hover:border-slate-300 bg-white"
                          }`}>
                          <button
                            type="button"
                            onClick={() => onOpenDocument(doc.docId)}
                            className="w-full text-left flex items-start gap-2.5">
                            <div className="h-10 w-8 rounded border border-slate-200 bg-slate-100 shrink-0 overflow-hidden flex items-center justify-center">
                              {doc.thumbnailDataUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={doc.thumbnailDataUrl}
                                  alt={doc.title}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <FileText className="h-4 w-4 text-slate-400" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-slate-800 truncate">
                                {doc.title}
                              </div>
                              <div className="text-[10px] text-slate-500 mt-0.5">
                                {doc.pageCount} page
                                {doc.pageCount === 1 ? "" : "s"}
                              </div>
                            </div>
                          </button>

                          <div className="flex items-center justify-end gap-1 mt-1.5 pt-1.5 border-t border-slate-100">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 px-2 text-[10px] gap-1"
                              onClick={() => onDuplicateDocument(doc.docId)}>
                              <Copy className="h-3 w-3" />
                              Copy
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 px-2 text-[10px] text-rose-600 hover:text-rose-700 gap-1"
                              disabled={documents.length <= 1}
                              onClick={() => onDeleteDocument(doc.docId)}>
                              <Trash2 className="h-3 w-3" />
                              Delete
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      )}
    </aside>
  );
}
