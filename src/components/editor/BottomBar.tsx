"use client";

import React from "react";
import { LayoutGrid, Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

interface BottomBarProps {
  currentPageIndex: number;
  totalPages: number;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  onFitWidth: () => void;
  onOpenGridView: () => void;
}

export function BottomBar({
  currentPageIndex,
  totalPages,
  zoom,
  onZoomChange,
  onFitWidth,
  onOpenGridView,
}: BottomBarProps) {
  return (
    <footer
      className="h-10 shrink-0 bg-white border-t border-slate-200 px-4 flex
        items-center justify-between text-xs text-slate-600 select-none z-20">
      <div className="flex items-center gap-3">
        <span className="font-medium text-slate-700">
          Page {Math.min(currentPageIndex + 1, Math.max(1, totalPages))} of{" "}
          {totalPages}
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs gap-1 text-slate-600"
          onClick={onFitWidth}>
          <Maximize2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Fit</span>
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => onZoomChange(Math.max(0.3, zoom - 0.1))}>
          <ZoomOut className="h-3.5 w-3.5" />
        </Button>

        <div className="w-28 hidden sm:block">
          <Slider
            value={[Math.round(zoom * 100)]}
            min={30}
            max={200}
            step={5}
            onValueChange={(val) => {
              const v = Array.isArray(val) ? val[0] : val;
              onZoomChange(v / 100);
            }}
          />
        </div>

        <span className="w-11 text-center font-medium tabular-nums">
          {Math.round(zoom * 100)}%
        </span>

        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => onZoomChange(Math.min(2.0, zoom + 0.1))}>
          <ZoomIn className="h-3.5 w-3.5" />
        </Button>

        <div className="h-4 w-px bg-slate-200 mx-1" />

        <Button
          variant="outline"
          size="sm"
          className="h-7 px-2.5 text-xs gap-1.5"
          onClick={onOpenGridView}>
          <LayoutGrid className="h-3.5 w-3.5" />
          <span>Grid View ({totalPages})</span>
        </Button>
      </div>
    </footer>
  );
}
