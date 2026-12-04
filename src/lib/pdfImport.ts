"use client";

import type { PdfPage } from "@/types/editor";
import { uploadAssetDataUrl } from "./api";

function uid(prefix = "page"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

type Run = {
  text: string;
  x: number;
  y: number; // top of the text box (top-left origin, scale 1)
  width: number;
  height: number;
  fontSize: number;
  fontName: string;
  fontFamily: string;
  ascent: number;
  descent: number; // negative or zero
  fontWeight: "normal" | "bold";
  fontStyle: "normal" | "italic";
};

type Box = { x: number; y: number; width: number; height: number };

type ResolvedFont = {
  fontFamily: string;
  fontWeight: "normal" | "bold";
  fontStyle: "normal" | "italic";
};

// Common PDF fonts -> best matching web/system stack (metric-compatible where possible)
const FONT_MAP: [RegExp, string][] = [
  [/calibri/i, `Calibri, Carlito, "Segoe UI", Arial, sans-serif`],
  [/cambria/i, `Cambria, Caladea, Georgia, serif`],
  [
    /arial|helvetica|liberation ?sans/i,
    `Arial, "Liberation Sans", Helvetica, sans-serif`,
  ],
  [
    /times|liberation ?serif/i,
    `"Times New Roman", "Liberation Serif", Times, serif`,
  ],
  [/courier|consolas|mono/i, `"Courier New", Consolas, monospace`],
  [/georgia/i, `Georgia, serif`],
  [/verdana/i, `Verdana, sans-serif`],
  [/tahoma/i, `Tahoma, sans-serif`],
  [/trebuchet/i, `"Trebuchet MS", sans-serif`],
  [/garamond/i, `Garamond, "EB Garamond", serif`],
  [/roboto/i, `Roboto, Arial, sans-serif`],
  [/open ?sans/i, `"Open Sans", Arial, sans-serif`],
  [/lato/i, `Lato, Arial, sans-serif`],
  [/montserrat/i, `Montserrat, Arial, sans-serif`],
  [/poppins/i, `Poppins, Arial, sans-serif`],
  [/inter/i, `Inter, Arial, sans-serif`],
  [/literata/i, `Literata, Georgia, "Times New Roman", serif`],
  [/calibri/i, `Calibri, Carlito, "Segoe UI", Arial, sans-serif`],
];

function resolveFont(
  page: any,
  fontName: string,
  styleFamily: string,
): ResolvedFont {
  let realName = "";
  let bold = false;
  let italic = false;

  try {
    if (page.commonObjs.has(fontName)) {
      const f = page.commonObjs.get(fontName);
      realName = String(f?.name ?? "");
      bold = !!f?.bold;
      italic = !!f?.italic;
    }
  } catch {
    /* font object not resolved, fall back to heuristics */
  }

  // Strip subset prefix: "ABCDEF+Calibri-Bold" -> "Calibri-Bold"
  const clean = realName.replace(/^[A-Z]{6}\+/, "");
  const probe = `${clean} ${styleFamily}`;

  if (/bold|black|heavy|semibold|demi/i.test(clean)) bold = true;
  if (/italic|oblique/i.test(clean)) italic = true;

  const hit = FONT_MAP.find(([re]) => re.test(probe));
  const family = hit
    ? hit[1]
    : /serif/i.test(styleFamily) && !/sans/i.test(styleFamily)
      ? `"Times New Roman", serif`
      : /mono/i.test(styleFamily)
        ? `"Courier New", monospace`
        : `Arial, Helvetica, sans-serif`;

  // Put the real family name first so installed/loaded fonts are used when available
  const first = clean
    .split(/[-,]/)[0]
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .trim();
  const fontFamily = first && !hit ? `"${first}", ${family}` : family;

  return {
    fontFamily,
    fontWeight: bold ? "bold" : "normal",
    fontStyle: italic ? "italic" : "normal",
  };
}

// Merge adjacent runs on the same line into one editable line
function mergeRuns(runs: Run[]): Run[] {
  const sorted = [...runs].sort((a, b) => a.y - b.y || a.x - b.x);
  const out: Run[] = [];
  for (const r of sorted) {
    const prev = out[out.length - 1];
    const gap = prev ? r.x - (prev.x + prev.width) : 0;
    if (
      prev &&
      Math.abs(prev.y - r.y) < prev.fontSize * 0.3 &&
      prev.fontName === r.fontName &&
      Math.abs(prev.fontSize - r.fontSize) < 0.5 &&
      gap < prev.fontSize * 0.6 &&
      r.x >= prev.x
    ) {
      prev.text += (gap > prev.fontSize * 0.15 ? " " : "") + r.text;
      prev.width = r.x + r.width - prev.x;
    } else {
      out.push({ ...r });
    }
  }
  return out;
}

function toPixelBox(
  ctx: CanvasRenderingContext2D,
  b: Box,
  scale: number,
  pad = 0,
) {
  const x = Math.max(0, Math.floor((b.x - pad) * scale));
  const y = Math.max(0, Math.floor((b.y - pad) * scale));
  const w = Math.min(
    ctx.canvas.width - x,
    Math.ceil((b.width + pad * 2) * scale),
  );
  const h = Math.min(
    ctx.canvas.height - y,
    Math.ceil((b.height + pad * 2) * scale),
  );
  return { x, y, w, h };
}

// Text color = darkest pixel inside the run's box
function sampleTextColor(
  ctx: CanvasRenderingContext2D,
  b: Box,
  scale: number,
): string {
  const { x, y, w, h } = toPixelBox(ctx, b, scale);
  if (w <= 0 || h <= 0) return "rgb(0,0,0)";
  const d = ctx.getImageData(x, y, w, h).data;
  let min = Infinity,
    r = 0,
    g = 0,
    bl = 0;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    if (lum < min) {
      min = lum;
      r = d[i];
      g = d[i + 1];
      bl = d[i + 2];
    }
  }
  return `rgb(${r},${g},${bl})`;
}

// Counts dark ("ink") pixels inside a box
function countInk(
  ctx: CanvasRenderingContext2D,
  b: Box,
  scale: number,
): number {
  const { x, y, w, h } = toPixelBox(ctx, b, scale);
  if (w <= 0 || h <= 0) return 0;
  const d = ctx.getImageData(x, y, w, h).data;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    if (lum < 160) n++;
  }
  return n;
}

// Fallback only: paint over the text area with the page background color
function eraseBox(
  ctx: CanvasRenderingContext2D,
  run: Run,
  scale: number,
  bgColor: string,
) {
  const pad = run.fontSize * 0.15;
  const box: Box = {
    x: run.x,
    y: run.y,
    width: run.width,
    height: run.height,
  };
  const { x, y, w, h } = toPixelBox(ctx, box, scale, pad);
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = bgColor;
  ctx.fillRect(x, y, w, h);
}

export async function importPdfFileToPages(
  file: File,
  onProgress?: (current: number, total: number) => void,
): Promise<{ pages: PdfPage[]; thumbnailDataUrl: string }> {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const { OPS } = pdfjsLib;

  const TEXT_OPS = new Set<number>([
    OPS.showText,
    OPS.showSpacedText,
    OPS.nextLineShowText,
    OPS.nextLineSetSpacingShowText,
  ]);

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;

  const pages: PdfPage[] = [];
  let thumbnailDataUrl = "";

  for (let i = 1; i <= pdf.numPages; i++) {
    onProgress?.(i, pdf.numPages);
    const page = await pdf.getPage(i);

    const baseViewport = page.getViewport({ scale: 1 });
    const renderScale = 2; // 2x for crisp high-DPI editing & export
    const renderViewport = page.getViewport({ scale: renderScale });

    const newCanvas = () => {
      const c = document.createElement("canvas");
      c.width = Math.floor(renderViewport.width);
      c.height = Math.floor(renderViewport.height);
      const cx = c.getContext("2d");
      if (!cx) throw new Error("Could not initialize 2D canvas context");
      cx.fillStyle = "#ffffff";
      cx.fillRect(0, 0, c.width, c.height);
      return { c, cx };
    };

    // ---- 1) Full render (with text): thumbnail + color sampling ----
    const { c: fullCanvas, cx: fullCtx } = newCanvas();
    await page.render({
      canvasContext: fullCtx,
      viewport: renderViewport,
      canvas: fullCanvas,
    }).promise;

    if (i === 1) {
      const thumbCanvas = document.createElement("canvas");
      const thumbW = 240;
      const thumbH = Math.round(
        (baseViewport.height / baseViewport.width) * thumbW,
      );
      thumbCanvas.width = thumbW;
      thumbCanvas.height = thumbH;
      const tCtx = thumbCanvas.getContext("2d");
      if (tCtx) {
        tCtx.drawImage(fullCanvas, 0, 0, thumbW, thumbH);
        thumbnailDataUrl = thumbCanvas.toDataURL("image/jpeg", 0.78);
      }
    }

    // ---- 2) Extract editable text ----
    const textContent = await page.getTextContent();
    const rawRuns: Run[] = [];

    for (const item of textContent.items) {
      if (!("str" in item) || item.str.trim().length === 0) continue;

      // PDF space -> top-left-origin viewport space
      const [, , c, d, e, f] = pdfjsLib.Util.transform(
        baseViewport.transform,
        item.transform,
      );
      const fontSize = Math.hypot(c, d);
      const style = (textContent.styles as any)[item.fontName] ?? {};
      const ascent = typeof style.ascent === "number" ? style.ascent : 0.9;
      const descent = typeof style.descent === "number" ? style.descent : -0.2;

      const resolved = resolveFont(page, item.fontName, style.fontFamily ?? "");

      rawRuns.push({
        text: item.str,
        x: e,
        y: f - fontSize * ascent, // f is the baseline; convert to top of box
        width: item.width,
        height: fontSize * (ascent - descent),
        fontSize,
        fontName: item.fontName,
        fontFamily: resolved.fontFamily,
        fontWeight: resolved.fontWeight,
        fontStyle: resolved.fontStyle,
        ascent,
        descent,
      });
    }

    const runs = mergeRuns(rawRuns);

    // Sample colors from the full render BEFORE anything is removed
    const colors = runs.map((r) => sampleTextColor(fullCtx, r, renderScale));
    const inkBefore = runs.reduce(
      (s, r) => s + countInk(fullCtx, r, renderScale),
      0,
    );

    // ---- 3) Text-free background render ----
    const opList = await page.getOperatorList();
    const { c: bgCanvas, cx: bgCtx } = newCanvas();

    await page.render({
      canvasContext: bgCtx,
      viewport: renderViewport,
      canvas: bgCanvas,
      // Skip every text-drawing operator (ignored by older pdf.js versions)
      operationsFilter: (index: number) => !TEXT_OPS.has(opList.fnArray[index]),
    } as any).promise;

    // ---- 4) Verify the text is really gone; otherwise fall back to erasing ----
    const inkAfter = runs.reduce(
      (s, r) => s + countInk(bgCtx, r, renderScale),
      0,
    );
    const filterWorked = inkBefore === 0 || inkAfter < inkBefore * 0.3;

    if (!filterWorked) {
      console.warn(
        "[importPdf] operationsFilter had no effect; using box-erase fallback. Upgrade pdfjs-dist for cleaner results.",
      );
      for (const r of runs) eraseBox(bgCtx, r, renderScale, "#ffffff");
    }

    // ---- 5) Build elements and upload the text-free background ----
    const elements = runs.map((t, idx) => ({
      id: uid("el"),
      type: "text" as const, // <-- match your editor's element type
      text: t.text,
      x: t.x,
      y: t.y,
      width: t.width,
      height: t.height,
      fontSize: t.fontSize,
      fontFamily: t.fontFamily,
      color: colors[idx],
      rotation: 0,
    }));

    const dataUrl = bgCanvas.toDataURL("image/png");

    const asset = await uploadAssetDataUrl({
      dataUrl,
      name: `${file.name}-page-${i}.png`,
      kind: "pdf_page",
    });

    pages.push({
      id: uid("page"),
      width: Math.round(baseViewport.width * 100) / 100,
      height: Math.round(baseViewport.height * 100) / 100,
      backgroundColor: "#ffffff",
      rotation: 0,
      backgroundImageUrl: asset.url,
      elements: elements as PdfPage["elements"],
    });
  }

  return { pages, thumbnailDataUrl };
}
