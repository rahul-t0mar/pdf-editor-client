"use client";

import React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Plus,
  Trash2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { PdfPage } from "@/types/editor";

interface PageGridModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pages: PdfPage[];
  activePageId: string;
  onSelectPage: (pageId: string) => void;
  onMovePage: (index: number, delta: -1 | 1) => void;
  onDuplicatePage: (pageId: string) => void;
  onDeletePage: (pageId: string) => void;
  onAddPage: () => void;
}

export function PageGridModal({
  open,
  onOpenChange,
  pages,
  activePageId,
  onSelectPage,
  onMovePage,
  onDuplicatePage,
  onDeletePage,
  onAddPage,
}: PageGridModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[82vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between pr-6">
            <span>Page Organizer ({pages.length} Pages)</span>
            <Button size="sm" onClick={onAddPage} className="gap-1.5 h-8">
              <Plus className="h-3.5 w-3.5" />
              Add Blank Page
            </Button>
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 overflow-y-auto p-1">
          {pages.map((page, index) => {
            const isActive = page.id === activePageId;
            return (
              <div
                key={page.id}
                className={`group rounded-xl border p-2.5 flex flex-col gap-2 transition-all bg-slate-50 ${
                  isActive
                    ? "border-violet-600 ring-2 ring-violet-200"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectPage(page.id);
                    onOpenChange(false);
                  }}
                  className="relative aspect-[3/4] w-full rounded-lg border border-slate-200 overflow-hidden bg-white shadow-sm flex items-center justify-center"
                  style={{ backgroundColor: page.backgroundColor || "#ffffff" }}
                >
                  {page.backgroundImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={page.backgroundImageUrl}
                      alt={`Page ${index + 1}`}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="text-[11px] text-slate-400 px-2 text-center">
                      {page.elements.length} element
                      {page.elements.length === 1 ? "" : "s"}
                    </div>
                  )}
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-900/75 text-white text-[10px] font-semibold">
                    {index + 1}
                  </span>
                </button>

                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      disabled={index === 0}
                      onClick={() => onMovePage(index, -1)}
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      disabled={index === pages.length - 1}
                      onClick={() => onMovePage(index, 1)}
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => onDuplicatePage(page.id)}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-rose-600 hover:text-rose-700"
                      disabled={pages.length <= 1}
                      onClick={() => onDeletePage(page.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
