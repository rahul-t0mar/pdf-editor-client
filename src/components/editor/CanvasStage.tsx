"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  FilePlus2,
  RotateCw,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type {
  DrawToolMode,
  PdfElement,
  PdfPage,
  Point2D,
} from "@/types/editor";

interface CanvasStageProps {
  pages: PdfPage[];
  activePageId: string;
  selectedElementId: string | null;
  zoom: number;
  drawMode: DrawToolMode;
  drawColor: string;
  drawWidth: number;
  onSelectPage: (pageId: string) => void;
  onSelectElement: (pageId: string, elementId: string | null) => void;
  onUpdateElement: (
    pageId: string,
    elementId: string,
    patch: Partial<PdfElement>,
    commitHistory?: boolean,
  ) => void;
  onCommitHistorySnapshot: () => void;
  onAddFreehandPath: (pageId: string, element: Omit<PdfElement, "id">) => void;
  onMovePage: (index: number, delta: -1 | 1) => void;
  onDuplicatePage: (pageId: string) => void;
  onAddPageAfter: (index: number) => void;
  onDeletePage: (pageId: string) => void;
}

type HandleDir = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

type DragState = {
  mode: "move" | "resize" | "rotate";
  pageId: string;
  elementId: string;
  handle?: HandleDir;
  startClientX: number;
  startClientY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
  origRot: number;
  centerX: number;
  centerY: number;
  pageWidth: number;
  pageHeight: number;
  moved: boolean;
};

type DragInit = {
  mode: "move" | "resize" | "rotate";
  pageId: string;
  element: PdfElement;
  pageWidth: number;
  pageHeight: number;
  clientX: number;
  clientY: number;
  handle?: HandleDir;
  centerX?: number;
  centerY?: number;
};

const RESIZE_HANDLES: { dir: HandleDir; cls: string }[] = [
  { dir: "nw", cls: "-top-1.5 -left-1.5 cursor-nwse-resize" },
  { dir: "n", cls: "-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize" },
  { dir: "ne", cls: "-top-1.5 -right-1.5 cursor-nesw-resize" },
  { dir: "e", cls: "top-1/2 -translate-y-1/2 -right-1.5 cursor-ew-resize" },
  { dir: "se", cls: "-bottom-1.5 -right-1.5 cursor-nwse-resize" },
  { dir: "s", cls: "-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize" },
  { dir: "sw", cls: "-bottom-1.5 -left-1.5 cursor-nesw-resize" },
  { dir: "w", cls: "top-1/2 -translate-y-1/2 -left-1.5 cursor-ew-resize" },
];

function resolveCssFont(fontFamily?: string): string {
  if (fontFamily === "Literata") {
    return "var(--font-literata), Georgia, serif";
  }
  return fontFamily || "Inter";
}

export function CanvasStage({
  pages,
  activePageId,
  selectedElementId,
  zoom,
  drawMode,
  drawColor,
  drawWidth,
  onSelectPage,
  onSelectElement,
  onUpdateElement,
  onCommitHistorySnapshot,
  onAddFreehandPath,
  onMovePage,
  onDuplicatePage,
  onAddPageAfter,
  onDeletePage,
}: CanvasStageProps) {
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [snapGuides, setSnapGuides] = useState<{
    pageId: string;
    x: number | null;
    y: number | null;
  } | null>(null);

  // Active freehand drawing state
  const [activeStroke, setActiveStroke] = useState<{
    pageId: string;
    points: Point2D[];
  } | null>(null);

  const dragRef = useRef<DragState | null>(null);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;

      const dx = (e.clientX - drag.startClientX) / zoom;
      const dy = (e.clientY - drag.startClientY) / zoom;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        drag.moved = true;
      }

      if (drag.mode === "move") {
        let nextX = drag.origX + dx;
        let nextY = drag.origY + dy;

        const snapThreshold = 6;
        const pageCenterX = drag.pageWidth / 2;
        const pageCenterY = drag.pageHeight / 2;
        const elCenterX = nextX + drag.origW / 2;
        const elCenterY = nextY + drag.origH / 2;

        let guideX: number | null = null;
        let guideY: number | null = null;

        if (Math.abs(elCenterX - pageCenterX) < snapThreshold) {
          nextX = pageCenterX - drag.origW / 2;
          guideX = pageCenterX;
        }
        if (Math.abs(elCenterY - pageCenterY) < snapThreshold) {
          nextY = pageCenterY - drag.origH / 2;
          guideY = pageCenterY;
        }

        setSnapGuides(
          guideX !== null || guideY !== null
            ? { pageId: drag.pageId, x: guideX, y: guideY }
            : null,
        );

        onUpdateElement(
          drag.pageId,
          drag.elementId,
          { x: Math.round(nextX * 10) / 10, y: Math.round(nextY * 10) / 10 },
          false,
        );
      } else if (drag.mode === "resize" && drag.handle) {
        let nextX = drag.origX;
        let nextY = drag.origY;
        let nextW = drag.origW;
        let nextH = drag.origH;
        const minSize = 14;

        if (drag.handle.includes("e")) {
          nextW = Math.max(minSize, drag.origW + dx);
        }
        if (drag.handle.includes("s")) {
          nextH = Math.max(minSize, drag.origH + dy);
        }
        if (drag.handle.includes("w")) {
          const clampedDx = Math.min(dx, drag.origW - minSize);
          nextX = drag.origX + clampedDx;
          nextW = drag.origW - clampedDx;
        }
        if (drag.handle.includes("n")) {
          const clampedDy = Math.min(dy, drag.origH - minSize);
          nextY = drag.origY + clampedDy;
          nextH = drag.origH - clampedDy;
        }

        onUpdateElement(
          drag.pageId,
          drag.elementId,
          {
            x: Math.round(nextX * 10) / 10,
            y: Math.round(nextY * 10) / 10,
            width: Math.round(nextW * 10) / 10,
            height: Math.round(nextH * 10) / 10,
          },
          false,
        );
      } else if (drag.mode === "rotate") {
        const angleRad = Math.atan2(
          e.clientY - drag.centerY,
          e.clientX - drag.centerX,
        );
        const angleDeg = Math.round((angleRad * 180) / Math.PI + 90);
        onUpdateElement(
          drag.pageId,
          drag.elementId,
          { rotation: angleDeg },
          false,
        );
      }
    };

    const handlePointerUp = () => {
      if (dragRef.current?.moved) {
        onCommitHistorySnapshot();
      }
      dragRef.current = null;
      setSnapGuides(null);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [zoom, onUpdateElement, onCommitHistorySnapshot]);

  // ---------------------------------------------------------------------
  // Drag handlers (all ref access lives here, outside the render JSX)
  // ---------------------------------------------------------------------

  const beginDrag = (init: DragInit) => {
    const el = init.element;
    dragRef.current = {
      mode: init.mode,
      pageId: init.pageId,
      elementId: el.id,
      handle: init.handle,
      startClientX: init.clientX,
      startClientY: init.clientY,
      origX: el.x,
      origY: el.y,
      origW: el.width,
      origH: el.height,
      origRot: el.rotation || 0,
      centerX: init.centerX ?? 0,
      centerY: init.centerY ?? 0,
      pageWidth: init.pageWidth,
      pageHeight: init.pageHeight,
      moved: false,
    };
  };

  const handleElementPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    page: PdfPage,
    el: PdfElement,
    isEditingThisText: boolean,
  ) => {
    if (drawMode !== "select") return;
    e.stopPropagation();
    onSelectPage(page.id);
    onSelectElement(page.id, el.id);
    if (isEditingThisText) return;
    if (editingTextId && editingTextId !== el.id) {
      setEditingTextId(null);
    }
    if (el.locked) return;

    const boxRect = e.currentTarget.getBoundingClientRect();
    beginDrag({
      mode: "move",
      pageId: page.id,
      element: el,
      pageWidth: page.width,
      pageHeight: page.height,
      clientX: e.clientX,
      clientY: e.clientY,
      centerX: boxRect.left + boxRect.width / 2,
      centerY: boxRect.top + boxRect.height / 2,
    });
  };

  const handleResizePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    page: PdfPage,
    el: PdfElement,
    handle: HandleDir,
  ) => {
    e.stopPropagation();
    beginDrag({
      mode: "resize",
      pageId: page.id,
      element: el,
      handle,
      pageWidth: page.width,
      pageHeight: page.height,
      clientX: e.clientX,
      clientY: e.clientY,
    });
  };

  const handleRotatePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    page: PdfPage,
    el: PdfElement,
  ) => {
    e.stopPropagation();
    const parent = e.currentTarget.parentElement?.getBoundingClientRect();
    beginDrag({
      mode: "rotate",
      pageId: page.id,
      element: el,
      pageWidth: page.width,
      pageHeight: page.height,
      clientX: e.clientX,
      clientY: e.clientY,
      centerX: parent ? parent.left + parent.width / 2 : e.clientX,
      centerY: parent ? parent.top + parent.height / 2 : e.clientY,
    });
  };

  // ---------------------------------------------------------------------
  // Freehand drawing handlers
  // ---------------------------------------------------------------------

  const startDrawOnPage = (
    e: React.PointerEvent<HTMLDivElement>,
    page: PdfPage,
  ) => {
    if (drawMode === "select") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / zoom;
    const y = (e.clientY - rect.top) / zoom;
    e.currentTarget.setPointerCapture(e.pointerId);
    setActiveStroke({ pageId: page.id, points: [{ x, y }] });
  };

  const moveDrawOnPage = (
    e: React.PointerEvent<HTMLDivElement>,
    page: PdfPage,
  ) => {
    if (!activeStroke || activeStroke.pageId !== page.id) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(page.width, (e.clientX - rect.left) / zoom));
    const y = Math.max(0, Math.min(page.height, (e.clientY - rect.top) / zoom));
    setActiveStroke((prev) =>
      prev ? { ...prev, points: [...prev.points, { x, y }] } : null,
    );
  };

  const endDrawOnPage = (page: PdfPage) => {
    if (!activeStroke || activeStroke.pageId !== page.id) return;
    const pts = activeStroke.points;
    setActiveStroke(null);
    if (pts.length < 2) return;

    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const maxX = Math.max(...xs);
    const maxY = Math.max(...ys);
    const width = Math.max(8, maxX - minX);
    const height = Math.max(8, maxY - minY);

    const normalized = pts.map((p) => ({
      x: (p.x - minX) / width,
      y: (p.y - minY) / height,
    }));

    onAddFreehandPath(page.id, {
      type: "path",
      x: minX,
      y: minY,
      width,
      height,
      stroke: drawMode === "highlighter" ? "#FACC15" : drawColor,
      strokeWidth:
        drawMode === "highlighter" ? Math.max(12, drawWidth) : drawWidth,
      opacity: drawMode === "highlighter" ? 0.45 : 1,
      points: normalized,
    });
  };

  return (
    <main
      className="flex-1 overflow-auto bg-[#EBEDF0] p-6 sm:p-10 flex flex-col items-center gap-8"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setEditingTextId(null);
          onSelectElement(activePageId, null);
        }
      }}>
      {pages.map((page, pageIndex) => {
        const isPageActive = page.id === activePageId;
        const scaledW = page.width * zoom;
        const scaledH = page.height * zoom;

        return (
          <div key={page.id} className="flex flex-col items-center gap-2">
            {/* Page Header Bar */}
            <div
              className="flex items-center justify-between text-xs text-slate-600 px-1"
              style={{ width: Math.max(240, scaledW) }}>
              <button
                type="button"
                onClick={() => onSelectPage(page.id)}
                className={`font-medium px-2 py-0.5 rounded ${
                  isPageActive
                    ? "bg-violet-100 text-violet-800"
                    : "text-slate-600 hover:bg-slate-200/70"
                }`}>
                Page {pageIndex + 1}
              </button>

              <div className="flex items-center gap-0.5">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-slate-500 hover:text-slate-900"
                  disabled={pageIndex === 0}
                  onClick={() => onMovePage(pageIndex, -1)}
                  title="Move page up">
                  <ArrowUp className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-slate-500 hover:text-slate-900"
                  disabled={pageIndex === pages.length - 1}
                  onClick={() => onMovePage(pageIndex, 1)}
                  title="Move page down">
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-slate-500 hover:text-slate-900"
                  onClick={() => onDuplicatePage(page.id)}
                  title="Duplicate page">
                  <Copy className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-slate-500 hover:text-slate-900"
                  onClick={() => onAddPageAfter(pageIndex)}
                  title="Add blank page below">
                  <FilePlus2 className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-slate-500 hover:text-rose-600"
                  disabled={pages.length <= 1}
                  onClick={() => onDeletePage(page.id)}
                  title="Delete page">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            {/* Paper Sheet Container */}
            <div
              className={`relative shadow-lg transition-shadow ${
                isPageActive
                  ? "ring-2 ring-violet-500/70"
                  : "ring-1 ring-slate-300"
              }`}
              style={{
                width: scaledW,
                height: scaledH,
                backgroundColor: page.backgroundColor || "#ffffff",
                cursor: drawMode !== "select" ? "crosshair" : "default",
              }}
              onPointerDown={(e) => {
                onSelectPage(page.id);
                if (drawMode !== "select") {
                  startDrawOnPage(e, page);
                  return;
                }
                if (e.target === e.currentTarget) {
                  setEditingTextId(null);
                  onSelectElement(page.id, null);
                }
              }}
              onPointerMove={(e) => moveDrawOnPage(e, page)}
              onPointerUp={() => endDrawOnPage(page)}>
              {/* Unscaled inner coordinate system scaled cleanly by CSS transform */}
              <div
                className="origin-top-left relative"
                style={{
                  width: page.width,
                  height: page.height,
                  transform: `scale(${zoom})`,
                }}>
                {/* Uploaded PDF Page Background Image */}
                {page.backgroundImageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={page.backgroundImageUrl}
                    alt={`PDF Page ${pageIndex + 1}`}
                    draggable={false}
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
                  />
                )}

                {/* Smart Alignment Snap Guides */}
                {snapGuides && snapGuides.pageId === page.id && (
                  <>
                    {snapGuides.x !== null && (
                      <div
                        className="absolute top-0 bottom-0 w-px bg-fuchsia-500 pointer-events-none z-50"
                        style={{ left: snapGuides.x }}
                      />
                    )}
                    {snapGuides.y !== null && (
                      <div
                        className="absolute left-0 right-0 h-px bg-fuchsia-500 pointer-events-none z-50"
                        style={{ top: snapGuides.y }}
                      />
                    )}
                  </>
                )}

                {/* Active Freehand Preview Stroke */}
                {activeStroke &&
                  activeStroke.pageId === page.id &&
                  activeStroke.points.length > 1 && (
                    <svg
                      className="absolute inset-0 pointer-events-none z-40"
                      width={page.width}
                      height={page.height}>
                      <polyline
                        fill="none"
                        stroke={
                          drawMode === "highlighter" ? "#FACC15" : drawColor
                        }
                        strokeWidth={
                          drawMode === "highlighter"
                            ? Math.max(12, drawWidth)
                            : drawWidth
                        }
                        strokeOpacity={drawMode === "highlighter" ? 0.45 : 1}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={activeStroke.points
                          .map((p) => `${p.x},${p.y}`)
                          .join(" ")}
                      />
                    </svg>
                  )}

                {/* Page Elements */}
                {page.elements.map((el) => {
                  const isSelected =
                    isPageActive && selectedElementId === el.id;
                  const isEditingThisText = editingTextId === el.id;

                  return (
                    <div
                      key={el.id}
                      onPointerDown={(e) =>
                        handleElementPointerDown(e, page, el, isEditingThisText)
                      }
                      onDoubleClick={(e) => {
                        if (drawMode !== "select") return;
                        if (el.type === "text" && !el.locked) {
                          e.stopPropagation();
                          setEditingTextId(el.id);
                        }
                      }}
                      className={`absolute group ${
                        drawMode !== "select"
                          ? "pointer-events-none"
                          : el.locked
                            ? "cursor-not-allowed"
                            : "cursor-move"
                      }`}
                      style={{
                        left: el.x,
                        top: el.y,
                        width: el.width,
                        height: el.height,
                        transform: `rotate(${el.rotation || 0}deg)`,
                        opacity: el.opacity ?? 1,
                      }}>
                      {/* Render element content */}
                      {(el.type === "rect" ||
                        el.type === "whiteout" ||
                        el.type === "highlight") && (
                        <div
                          className="w-full h-full"
                          style={{
                            backgroundColor: el.fill || "transparent",
                            border:
                              (el.strokeWidth || 0) > 0
                                ? `${el.strokeWidth}px solid ${
                                    el.stroke || "#0F172A"
                                  }`
                                : "none",
                            borderRadius: el.borderRadius || 0,
                          }}
                        />
                      )}

                      {el.type === "circle" && (
                        <div
                          className="w-full h-full rounded-full"
                          style={{
                            backgroundColor: el.fill || "#06B6D4",
                            border:
                              (el.strokeWidth || 0) > 0
                                ? `${el.strokeWidth}px solid ${
                                    el.stroke || "#0F172A"
                                  }`
                                : "none",
                          }}
                        />
                      )}

                      {(el.type === "line" || el.type === "arrow") && (
                        <svg
                          className="w-full h-full overflow-visible"
                          viewBox={`0 0 ${Math.max(10, el.width)} ${Math.max(
                            10,
                            el.height,
                          )}`}
                          preserveAspectRatio="none">
                          <line
                            x1={0}
                            y1={el.height / 2}
                            x2={el.width}
                            y2={el.height / 2}
                            stroke={el.stroke || "#0F172A"}
                            strokeWidth={el.strokeWidth || 2}
                            strokeLinecap="round"
                          />
                          {el.type === "arrow" && (
                            <polyline
                              fill="none"
                              stroke={el.stroke || "#0F172A"}
                              strokeWidth={el.strokeWidth || 2}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              points={`${el.width - 10},${
                                el.height / 2 - 6
                              } ${el.width},${el.height / 2} ${
                                el.width - 10
                              },${el.height / 2 + 6}`}
                            />
                          )}
                        </svg>
                      )}

                      {(el.type === "image" || el.type === "signature") &&
                        el.src && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={el.src}
                            alt={el.type}
                            draggable={false}
                            className="w-full h-full object-contain pointer-events-none select-none"
                          />
                        )}

                      {el.type === "path" &&
                        Array.isArray(el.points) &&
                        el.points.length > 1 && (
                          <svg
                            className="w-full h-full overflow-visible pointer-events-none"
                            viewBox={`0 0 ${el.width} ${el.height}`}>
                            <polyline
                              fill="none"
                              stroke={el.stroke || "#0F172A"}
                              strokeWidth={el.strokeWidth || 2}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              points={el.points
                                .map(
                                  (p) => `${p.x * el.width},${p.y * el.height}`,
                                )
                                .join(" ")}
                            />
                          </svg>
                        )}

                      {el.type === "text" &&
                        (isEditingThisText ? (
                          <textarea
                            autoFocus
                            value={el.text || ""}
                            onChange={(e) =>
                              onUpdateElement(
                                page.id,
                                el.id,
                                { text: e.target.value },
                                false,
                              )
                            }
                            onBlur={() => {
                              setEditingTextId(null);
                              onCommitHistorySnapshot();
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Escape") {
                                setEditingTextId(null);
                                onCommitHistorySnapshot();
                              }
                            }}
                            className="w-full h-full resize-none outline-none bg-transparent p-1 leading-[1.28]"
                            style={{
                              fontFamily: resolveCssFont(el.fontFamily),
                              fontSize: el.fontSize || 16,
                              fontWeight: el.fontWeight || "normal",
                              fontStyle: el.fontStyle || "normal",
                              textDecoration: `${
                                el.underline ? "underline " : ""
                              }${el.strikethrough ? "line-through" : ""}`.trim(),
                              textAlign: el.textAlign || "left",
                              color: el.color || "#0F172A",
                              backgroundColor:
                                el.backgroundColor || "transparent",
                            }}
                          />
                        ) : (
                          <div
                            className="w-full h-full p-1 whitespace-pre-wrap break-words leading-[1.28] select-none overflow-hidden"
                            style={{
                              fontFamily: resolveCssFont(el.fontFamily),
                              fontSize: el.fontSize || 16,
                              fontWeight: el.fontWeight || "normal",
                              fontStyle: el.fontStyle || "normal",
                              textDecoration: `${
                                el.underline ? "underline " : ""
                              }${el.strikethrough ? "line-through" : ""}`.trim(),
                              textAlign: el.textAlign || "left",
                              color: el.color || "#0F172A",
                              backgroundColor:
                                el.backgroundColor || "transparent",
                            }}>
                            {el.text}
                          </div>
                        ))}

                      {/* Hover outline */}
                      {!isSelected && drawMode === "select" && (
                        <div className="pointer-events-none absolute inset-0 border border-transparent group-hover:border-violet-400/70" />
                      )}

                      {/* Active selection box with 8 resize handles & rotation knob */}
                      {isSelected && (
                        <>
                          <div className="pointer-events-none absolute inset-0 border-[1.5px] border-violet-600" />
                          {!el.locked &&
                            !isEditingThisText &&
                            RESIZE_HANDLES.map((h) => (
                              <div
                                key={h.dir}
                                onPointerDown={(e) =>
                                  handleResizePointerDown(e, page, el, h.dir)
                                }
                                className={`absolute h-3 w-3 rounded-full bg-white border-[1.5px] border-violet-600 shadow-sm ${h.cls}`}
                              />
                            ))}

                          {/* Rotation knob */}
                          {!el.locked && !isEditingThisText && (
                            <div
                              onPointerDown={(e) =>
                                handleRotatePointerDown(e, page, el)
                              }
                              className="absolute -bottom-7 left-1/2 -translate-x-1/2 h-5 w-5 rounded-full bg-white border border-violet-600 shadow flex items-center justify-center cursor-grab text-violet-600 hover:bg-violet-50"
                              title="Rotate">
                              <RotateCw className="h-3 w-3" />
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </main>
  );
}
