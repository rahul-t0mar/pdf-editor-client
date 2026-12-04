import { createStore, get, set, del, values } from "idb-keyval";
import type {
  AssetItem,
  DeviceSession,
  PdfDocumentModel,
  PdfDocumentSummary,
} from "@/types/editor";

// ---------------------------------------------------------------------------
// Client-side storage (IndexedDB). Call these only from client code
// (useEffect / event handlers in files marked "use client").
// ---------------------------------------------------------------------------

function makeStores() {
  return {
    docs: createStore("pdf-studio-docs", "documents"),
    assets: createStore("pdf-studio-assets", "assets"),
    meta: createStore("pdf-studio-meta", "meta"),
  };
}

let _stores: ReturnType<typeof makeStores> | null = null;

function stores() {
  if (typeof indexedDB === "undefined") {
    throw new Error("Local storage is only available in the browser");
  }
  return (_stores ??= makeStores());
}

const now = () => new Date().toISOString();

// Ask the browser not to evict our data under storage pressure
async function keepStorage() {
  try {
    await navigator.storage?.persist?.();
  } catch {
    // ignore
  }
}

// ---------- Session ----------
type SavedSession = {
  deviceId: string;
  workspaceName: string;
  createdAt: string;
};

function buildSession(s: SavedSession, isNewDevice: boolean): DeviceSession {
  return {
    ...s,
    isNewDevice,
    storageMode: "local-fallback", // data lives in the browser, not MongoDB
    lastActiveAt: now(),
  };
}

export async function getSession(): Promise<DeviceSession> {
  const { meta } = stores();
  const saved = await get<SavedSession>("session", meta);
  if (saved) return buildSession(saved, false);

  const fresh: SavedSession = {
    deviceId: crypto.randomUUID(),
    workspaceName: "My Workspace",
    createdAt: now(),
  };
  await set("session", fresh, meta);
  keepStorage();
  return buildSession(fresh, true);
}

export async function updateSessionName(
  workspaceName: string,
): Promise<DeviceSession> {
  const current = await getSession();
  const saved: SavedSession = {
    deviceId: current.deviceId,
    workspaceName,
    createdAt: current.createdAt ?? now(),
  };
  await set("session", saved, stores().meta);
  return buildSession(saved, false);
}

// ---------- Documents ----------
export async function listDocuments(): Promise<PdfDocumentSummary[]> {
  const docs = await values<PdfDocumentModel>(stores().docs);
  return docs
    .map((d) => ({
      docId: d.docId,
      title: d.title,
      sourceType: d.sourceType,
      thumbnailDataUrl: d.thumbnailDataUrl,
      pageCount: d.pages?.length ?? 0,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
    }))
    .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
}

export async function createDocument(payload: {
  title: string;
  sourceType: "blank" | "template" | "uploaded_pdf";
  pages: PdfDocumentModel["pages"];
  thumbnailDataUrl?: string;
}): Promise<PdfDocumentModel> {
  const doc: PdfDocumentModel = {
    ...payload,
    docId: crypto.randomUUID(),
    createdAt: now(),
    updatedAt: now(),
  };
  await set(doc.docId, doc, stores().docs);
  return doc;
}

export async function getDocument(docId: string): Promise<PdfDocumentModel> {
  const doc = await get<PdfDocumentModel>(docId, stores().docs);
  if (!doc) throw new Error("Document not found");
  return doc;
}

export async function updateDocument(
  docId: string,
  patch: Partial<
    Pick<PdfDocumentModel, "title" | "pages" | "thumbnailDataUrl">
  >,
): Promise<PdfDocumentModel> {
  const existing = await getDocument(docId);
  const updated: PdfDocumentModel = {
    ...existing,
    ...patch,
    updatedAt: now(),
  };
  await set(docId, updated, stores().docs);
  return updated;
}

export async function duplicateDocument(
  docId: string,
): Promise<PdfDocumentModel> {
  const existing = await getDocument(docId);
  const copy: PdfDocumentModel = {
    ...structuredClone(existing),
    docId: crypto.randomUUID(),
    title: `${existing.title} (copy)`,
    createdAt: now(),
    updatedAt: now(),
  };
  await set(copy.docId, copy, stores().docs);
  return copy;
}

export async function deleteDocument(docId: string): Promise<void> {
  await del(docId, stores().docs);
}

// ---------- Export (still uses the server) ----------
export async function exportDocumentPdf(doc: PdfDocumentModel): Promise<Blob> {
  const res = await fetch(
    `/api/documents/${encodeURIComponent(doc.docId)}/export`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ document: doc }),
    },
  );
  if (!res.ok) {
    throw new Error(`Failed to export PDF (${res.status})`);
  }
  return res.blob();
}

// ---------- Assets ----------
function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

function mimeFromDataUrl(dataUrl: string): string {
  const m = /^data:([^;,]+)/.exec(dataUrl);
  return m ? m[1] : "application/octet-stream";
}

export async function listAssets(
  kind?: "image" | "signature" | "pdf_page",
): Promise<AssetItem[]> {
  const all = await values<AssetItem>(stores().assets);
  return all
    .filter((a) => !kind || a.kind === kind)
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
}

export async function uploadAssetFile(
  file: File,
  kind: "image" | "signature" = "image",
): Promise<AssetItem> {
  const url = await fileToDataUrl(file);
  const asset: AssetItem = {
    assetId: crypto.randomUUID(),
    name: file.name,
    kind,
    mimeType: file.type || mimeFromDataUrl(url),
    url,
    createdAt: now(),
  };
  await set(asset.assetId, asset, stores().assets);
  return asset;
}

export async function uploadAssetDataUrl(payload: {
  dataUrl: string;
  name: string;
  kind: "image" | "signature" | "pdf_page";
}): Promise<AssetItem> {
  const asset: AssetItem = {
    assetId: crypto.randomUUID(),
    name: payload.name,
    kind: payload.kind,
    mimeType: mimeFromDataUrl(payload.dataUrl),
    url: payload.dataUrl,
    createdAt: now(),
  };
  await set(asset.assetId, asset, stores().assets);
  return asset;
}

export async function deleteAsset(assetId: string): Promise<void> {
  await del(assetId, stores().assets);
}
