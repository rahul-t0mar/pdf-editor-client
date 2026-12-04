"use client";

import React from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Check,
  Copy,
  Italic,
  Lock,
  Minus,
  Palette,
  Plus,
  RotateCw,
  Strikethrough,
  Trash2,
  Underline,
  Unlock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { PAGE_PRESETS } from "@/lib/templates";
import type { DrawToolMode, PdfElement, PdfPage } from "@/types/editor";

const SWATCHES = [
  "#0F172A",
  "#334155",
  "#64748B",
  "#FFFFFF",
  "#EF4444",
  "#F97316",
  "#EAB308",
  "#22C55E",
  "#06B6D4",
  "#3B82F6",
  "#EC4899",
];

const FONTS = [
  "Inter",
  "Literata",
  "Georgia",
  "Times New Roman",
  "Courier New",
  "Playfair Display",
];

interface ContextToolbarProps {
  selectedElement: PdfElement | null;
  activePage: PdfPage | null;
  drawMode: DrawToolMode;
  drawColor: string;
  drawWidth: number;
  onDrawColorChange: (color: string) => void;
  onDrawWidthChange: (width: number) => void;
  onExitDrawMode: () => void;
  onUpdateElement: (patch: Partial<PdfElement>) => void;
  onDuplicateElement: () => void;
  onDeleteElement: () => void;
  onLayerChange: (dir: "forward" | "backward") => void;
  onUpdatePage: (patch: Partial<PdfPage>) => void;
  onAddBlankPage: () => void;
  onDuplicatePage: () => void;
}

function ColorPickerPopover({
  label,
  value,
  allowTransparent = false,
  onChange,
}: {
  label: string;
  value: string;
  allowTransparent?: boolean;
  onChange: (color: string) => void;
}) {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2 gap-1.5 text-xs font-medium border-slate-200"
          />
        }
      >
        <span
          className="h-3.5 w-3.5 rounded-sm border border-slate-300 shrink-0"
          style={{
            background:
              value === "transparent"
                ? "repeating-conic-gradient(#cbd5e1 0% 25%, #fff 0% 50%) 50% / 8px 8px"
                : value,
          }}
        />
        <span className="hidden sm:inline">{label}</span>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-3" align="start">
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-slate-700">{label}</div>
          <div className="grid grid-cols-6 gap-1.5">
            {SWATCHES.map((swatch) => (
              <button
                key={swatch}
                type="button"
                onClick={() => onChange(swatch)}
                className="h-6 w-6 rounded border border-slate-300 hover:scale-110 transition-transform"
                style={{ backgroundColor: swatch }}
                title={swatch}
              />
            ))}
          </div>
          {allowTransparent && (
            <Button
              variant="outline"
              size="sm"
              className="w-full h-7 text-xs"
              onClick={() => onChange("transparent")}
            >
              Transparent / No Fill
            </Button>
          )}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="color"
              value={value === "transparent" ? "#ffffff" : value}
              onChange={(e) => onChange(e.target.value)}
              className="h-7 w-9 rounded border border-slate-200 cursor-pointer p-0.5"
            />
            <Input
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="h-7 text-xs font-mono"
            />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function ContextToolbar({
  selectedElement,
  activePage,
  drawMode,
  drawColor,
  drawWidth,
  onDrawColorChange,
  onDrawWidthChange,
  onExitDrawMode,
  onUpdateElement,
  onDuplicateElement,
  onDeleteElement,
  onLayerChange,
  onUpdatePage,
  onAddBlankPage,
  onDuplicatePage,
}: ContextToolbarProps) {
  if (drawMode !== "select") {
    return (
      <div className="h-11 shrink-0 bg-violet-50 border-b border-violet-200 px-4 flex items-center justify-between gap-3 z-20">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-violet-900">
            {drawMode === "pen" ? "Freehand Pen Mode" : "Highlighter Mode"} —
            Click and drag directly on any PDF page
          </span>
          <ColorPickerPopover
            label="Ink Color"
            value={drawColor}
            onChange={onDrawColorChange}
          />
          <div className="flex items-center gap-2 w-36">
            <span className="text-xs text-gray-800 shrink-0">
              Size {drawWidth}px
            </span>
            <Slider
              value={[drawWidth]}
              min={1}
              max={24}
              step={1}
              onValueChange={(val) =>
                onDrawWidthChange(Array.isArray(val) ? val[0] : val)
              }
            />
          </div>
        </div>
        <Button
          size="sm"
          onClick={onExitDrawMode}
          className="h-7 bg-gray-500 hover:bg-gray-700 text-white text-xs gap-1"
        >
          <Check className="h-3.5 w-3.5" />
          Done Drawing
        </Button>
      </div>
    );
  }

  if (!selectedElement) {
    const matchedPreset = activePage
      ? PAGE_PRESETS.find(
          (p) =>
            Math.abs(p.width - activePage.width) < 2 &&
            Math.abs(p.height - activePage.height) < 2
        )?.id || "custom"
      : "a4";

    return (
      <div className="h-11 shrink-0 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-3 overflow-x-auto z-20">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Palette className="h-3.5 w-3.5" />
            Page
          </span>
          {activePage && (
            <>
              <ColorPickerPopover
                label="Background"
                value={activePage.backgroundColor || "#ffffff"}
                onChange={(color) => onUpdatePage({ backgroundColor: color })}
              />

              <Select
                value={matchedPreset}
                onValueChange={(val) => {
                  const preset = PAGE_PRESETS.find((p) => p.id === val);
                  if (preset) {
                    onUpdatePage({
                      width: preset.width,
                      height: preset.height,
                    });
                  }
                }}
              >
                <SelectTrigger className="h-7 w-40 text-xs">
                  <SelectValue placeholder="Page Size" />
                </SelectTrigger>
                <SelectContent>
                  {PAGE_PRESETS.map((p) => (
                    <SelectItem key={p.id} value={p.id} className="text-xs">
                      {p.label}
                    </SelectItem>
                  ))}
                  {matchedPreset === "custom" && (
                    <SelectItem value="custom" className="text-xs">
                      Custom ({Math.round(activePage.width)}×
                      {Math.round(activePage.height)})
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                size="sm"
                className="h-7 px-2.5 text-xs gap-1"
                onClick={() =>
                  onUpdatePage({
                    width: activePage.height,
                    height: activePage.width,
                  })
                }
              >
                <RotateCw className="h-3.5 w-3.5" />
                Flip Orientation
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2.5 text-xs gap-1"
            onClick={onDuplicatePage}
          >
            <Copy className="h-3.5 w-3.5" />
            Duplicate Page
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="h-7 px-2.5 text-xs gap-1"
            onClick={onAddBlankPage}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Page
          </Button>
        </div>
      </div>
    );
  }

  const isText = selectedElement.type === "text";
  const isShape =
    selectedElement.type === "rect" ||
    selectedElement.type === "circle" ||
    selectedElement.type === "whiteout" ||
    selectedElement.type === "highlight";
  const isStrokeOnly =
    selectedElement.type === "line" ||
    selectedElement.type === "arrow" ||
    selectedElement.type === "path";

  return (
    <div className="h-11 shrink-0 bg-white border-b border-slate-200 px-3 flex items-center justify-between gap-2 overflow-x-auto z-20">
      <div className="flex items-center gap-1.5">
        {isText && (
          <>
            <Select
              value={selectedElement.fontFamily || "Inter"}
              onValueChange={(val) => {
                if (val) onUpdateElement({ fontFamily: val });
              }}
            >
              <SelectTrigger className="h-7 w-36 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FONTS.map((f) => (
                  <SelectItem
                    key={f}
                    value={f}
                    className="text-xs"
                    style={{
                      fontFamily:
                        f === "Literata" ? "var(--font-literata), serif" : f,
                    }}
                  >
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex items-center border border-slate-200 rounded-md h-7">
              <button
                type="button"
                onClick={() =>
                  onUpdateElement({
                    fontSize: Math.max(8, (selectedElement.fontSize || 16) - 2),
                  })
                }
                className="px-1.5 h-full hover:bg-slate-100 text-slate-600"
              >
                <Minus className="h-3 w-3" />
              </button>
              <input
                type="number"
                value={Math.round(selectedElement.fontSize || 16)}
                onChange={(e) =>
                  onUpdateElement({
                    fontSize: Math.max(
                      6,
                      Math.min(160, Number(e.target.value) || 16)
                    ),
                  })
                }
                className="w-10 text-center text-xs font-medium outline-none bg-transparent"
              />
              <button
                type="button"
                onClick={() =>
                  onUpdateElement({
                    fontSize: Math.min(
                      160,
                      (selectedElement.fontSize || 16) + 2
                    ),
                  })
                }
                className="px-1.5 h-full hover:bg-slate-100 text-slate-600"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            <ColorPickerPopover
              label="Text"
              value={selectedElement.color || "#0F172A"}
              onChange={(color) => onUpdateElement({ color })}
            />

            <ColorPickerPopover
              label="Box Fill"
              value={selectedElement.backgroundColor || "transparent"}
              allowTransparent
              onChange={(backgroundColor) =>
                onUpdateElement({ backgroundColor })
              }
            />

            <Separator orientation="vertical" className="h-5 mx-0.5" />

            <Button
              variant={
                selectedElement.fontWeight === "bold" ? "secondary" : "ghost"
              }
              size="icon"
              className="h-7 w-7"
              onClick={() =>
                onUpdateElement({
                  fontWeight:
                    selectedElement.fontWeight === "bold" ? "normal" : "bold",
                })
              }
            >
              <Bold className="h-3.5 w-3.5" />
            </Button>

            <Button
              variant={
                selectedElement.fontStyle === "italic" ? "secondary" : "ghost"
              }
              size="icon"
              className="h-7 w-7"
              onClick={() =>
                onUpdateElement({
                  fontStyle:
                    selectedElement.fontStyle === "italic"
                      ? "normal"
                      : "italic",
                })
              }
            >
              <Italic className="h-3.5 w-3.5" />
            </Button>

            <Button
              variant={selectedElement.underline ? "secondary" : "ghost"}
              size="icon"
              className="h-7 w-7"
              onClick={() =>
                onUpdateElement({ underline: !selectedElement.underline })
              }
            >
              <Underline className="h-3.5 w-3.5" />
            </Button>

            <Button
              variant={selectedElement.strikethrough ? "secondary" : "ghost"}
              size="icon"
              className="h-7 w-7"
              onClick={() =>
                onUpdateElement({
                  strikethrough: !selectedElement.strikethrough,
                })
              }
            >
              <Strikethrough className="h-3.5 w-3.5" />
            </Button>

            <Separator orientation="vertical" className="h-5 mx-0.5" />

            <Button
              variant={
                (selectedElement.textAlign || "left") === "left"
                  ? "secondary"
                  : "ghost"
              }
              size="icon"
              className="h-7 w-7"
              onClick={() => onUpdateElement({ textAlign: "left" })}
            >
              <AlignLeft className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant={
                selectedElement.textAlign === "center" ? "secondary" : "ghost"
              }
              size="icon"
              className="h-7 w-7"
              onClick={() => onUpdateElement({ textAlign: "center" })}
            >
              <AlignCenter className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant={
                selectedElement.textAlign === "right" ? "secondary" : "ghost"
              }
              size="icon"
              className="h-7 w-7"
              onClick={() => onUpdateElement({ textAlign: "right" })}
            >
              <AlignRight className="h-3.5 w-3.5" />
            </Button>
          </>
        )}

        {isShape && (
          <>
            <ColorPickerPopover
              label="Fill"
              value={selectedElement.fill || "#000000"}
              allowTransparent
              onChange={(fill) => onUpdateElement({ fill })}
            />
            <ColorPickerPopover
              label="Border"
              value={selectedElement.stroke || "transparent"}
              allowTransparent
              onChange={(stroke) =>
                onUpdateElement({
                  stroke,
                  strokeWidth:
                    stroke === "transparent"
                      ? 0
                      : Math.max(1, selectedElement.strokeWidth || 2),
                })
              }
            />
            <div className="flex items-center gap-1.5 px-2">
              <span className="text-[11px] text-slate-500">Border</span>
              <Input
                type="number"
                min={0}
                max={20}
                value={selectedElement.strokeWidth || 0}
                onChange={(e) =>
                  onUpdateElement({
                    strokeWidth: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="h-7 w-14 text-xs"
              />
            </div>
            {(selectedElement.type === "rect" ||
              selectedElement.type === "whiteout") && (
              <div className="flex items-center gap-1.5 px-1">
                <span className="text-[11px] text-slate-500">Radius</span>
                <Input
                  type="number"
                  min={0}
                  max={60}
                  value={selectedElement.borderRadius || 0}
                  onChange={(e) =>
                    onUpdateElement({
                      borderRadius: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="h-7 w-14 text-xs"
                />
              </div>
            )}
          </>
        )}

        {isStrokeOnly && (
          <>
            <ColorPickerPopover
              label="Stroke"
              value={selectedElement.stroke || "#0F172A"}
              onChange={(stroke) => onUpdateElement({ stroke })}
            />
            <div className="flex items-center gap-1.5 px-2">
              <span className="text-[11px] text-slate-500">Weight</span>
              <Input
                type="number"
                min={1}
                max={30}
                value={selectedElement.strokeWidth || 2}
                onChange={(e) =>
                  onUpdateElement({
                    strokeWidth: Math.max(1, Number(e.target.value) || 2),
                  })
                }
                className="h-7 w-14 text-xs"
              />
            </div>
          </>
        )}

        {/* Opacity control for all elements */}
        <Separator orientation="vertical" className="h-5 mx-0.5" />
        <Popover>
          <PopoverTrigger
            render={<Button variant="outline" size="sm" className="h-7 px-2 text-xs" />}
          >
            Opacity {Math.round((selectedElement.opacity ?? 1) * 100)}%
          </PopoverTrigger>
          <PopoverContent className="w-52 p-3">
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium">
                <span>Transparency</span>
                <span>{Math.round((selectedElement.opacity ?? 1) * 100)}%</span>
              </div>
              <Slider
                value={[Math.round((selectedElement.opacity ?? 1) * 100)]}
                min={10}
                max={100}
                step={5}
                onValueChange={(val) => {
                  const v = Array.isArray(val) ? val[0] : val;
                  onUpdateElement({ opacity: v / 100 });
                }}
              />
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Right actions: Layering, Duplicate, Lock, Delete */}
      <div className="flex items-center gap-1 shrink-0">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => onLayerChange("forward")}
              />
            }
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </TooltipTrigger>
          <TooltipContent>Bring Forward</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => onLayerChange("backward")}
              />
            }
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </TooltipTrigger>
          <TooltipContent>Send Backward</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={onDuplicateElement}
              />
            }
          >
            <Copy className="h-3.5 w-3.5" />
          </TooltipTrigger>
          <TooltipContent>Duplicate (Ctrl+D)</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant={selectedElement.locked ? "secondary" : "ghost"}
                size="icon"
                className="h-7 w-7"
                onClick={() =>
                  onUpdateElement({ locked: !selectedElement.locked })
                }
              />
            }
          >
            {selectedElement.locked ? (
              <Lock className="h-3.5 w-3.5 text-amber-600" />
            ) : (
              <Unlock className="h-3.5 w-3.5" />
            )}
          </TooltipTrigger>
          <TooltipContent>
            {selectedElement.locked ? "Unlock" : "Lock Position"}
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                onClick={onDeleteElement}
              />
            }
          >
            <Trash2 className="h-3.5 w-3.5" />
          </TooltipTrigger>
          <TooltipContent>Delete (Del)</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}
