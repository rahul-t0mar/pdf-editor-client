export type ElementType =
  | "text"
  | "rect"
  | "circle"
  | "line"
  | "arrow"
  | "whiteout"
  | "highlight"
  | "image"
  | "signature"
  | "path";

export interface Point2D {
  x: number;
  y: number;
}

export interface PdfElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  opacity?: number;
  locked?: boolean;
  // Text properties
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: "normal" | "bold";
  fontStyle?: "normal" | "italic";
  underline?: boolean;
  strikethrough?: boolean;
  textAlign?: "left" | "center" | "right";
  color?: string;
  backgroundColor?: string;
  // Shape & path properties
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  borderRadius?: number;
  // Image / signature properties
  src?: string;
  // Freehand path points normalized to [0..1] inside bounding box
  points?: Point2D[];
}

export interface PdfPage {
  id: string;
  width: number;
  height: number;
  backgroundColor: string;
  rotation: number;
  backgroundImageUrl?: string;
  elements: PdfElement[];
}

export interface PdfDocumentModel {
  docId: string;
  title: string;
  sourceType: "blank" | "template" | "uploaded_pdf";
  pages: PdfPage[];
  thumbnailDataUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PdfDocumentSummary {
  docId: string;
  title: string;
  sourceType: "blank" | "template" | "uploaded_pdf";
  pageCount: number;
  thumbnailDataUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DeviceSession {
  deviceId: string;
  workspaceName: string;
  isNewDevice?: boolean;
  storageMode: "mongodb" | "local-fallback";
  createdAt?: string;
  lastActiveAt?: string;
}

export interface AssetItem {
  assetId: string;
  name: string;
  mimeType: string;
  kind: "image" | "signature" | "pdf_page";
  url: string;
  createdAt?: string;
}

export type SidebarTab =
  | "upload"
  | "templates"
  | "text"
  | "elements"
  | "uploads"
  | "draw"
  | "projects";

export type DrawToolMode = "select" | "pen" | "highlighter";
