import type {
  AssetItem,
  DeviceSession,
  PdfDocumentModel,
  PdfDocumentSummary,
} from "@/types/editor";

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) msg = data.error;
    } catch {
      // ignore non-json error
    }
    throw new Error(msg);
  }

  return res.json();
}

export async function getSession(): Promise<DeviceSession> {
  return apiFetch<DeviceSession>("/api/session");
}

export async function updateSessionName(
  workspaceName: string
): Promise<DeviceSession> {
  return apiFetch<DeviceSession>("/api/session", {
    method: "PATCH",
    body: JSON.stringify({ workspaceName }),
  });
}

export async function listDocuments(): Promise<PdfDocumentSummary[]> {
  const data = await apiFetch<{ documents: PdfDocumentSummary[] }>(
    "/api/documents"
  );
  return data.documents;
}

export async function createDocument(payload: {
  title: string;
  sourceType: "blank" | "template" | "uploaded_pdf";
  pages: PdfDocumentModel["pages"];
  thumbnailDataUrl?: string;
}): Promise<PdfDocumentModel> {
  const data = await apiFetch<{ document: PdfDocumentModel }>("/api/documents", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.document;
}

export async function getDocument(docId: string): Promise<PdfDocumentModel> {
  const data = await apiFetch<{ document: PdfDocumentModel }>(
    `/api/documents/${encodeURIComponent(docId)}`
  );
  return data.document;
}

export async function updateDocument(
  docId: string,
  patch: Partial<Pick<PdfDocumentModel, "title" | "pages" | "thumbnailDataUrl">>
): Promise<PdfDocumentModel> {
  const data = await apiFetch<{ document: PdfDocumentModel }>(
    `/api/documents/${encodeURIComponent(docId)}`,
    {
      method: "PUT",
      body: JSON.stringify(patch),
    }
  );
  return data.document;
}

export async function duplicateDocument(
  docId: string
): Promise<PdfDocumentModel> {
  const data = await apiFetch<{ document: PdfDocumentModel }>(
    `/api/documents/${encodeURIComponent(docId)}/duplicate`,
    {
      method: "POST",
    }
  );
  return data.document;
}

export async function deleteDocument(docId: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(
    `/api/documents/${encodeURIComponent(docId)}`,
    {
      method: "DELETE",
    }
  );
}

export async function exportDocumentPdf(
  doc: PdfDocumentModel
): Promise<Blob> {
  const res = await fetch(
    `/api/documents/${encodeURIComponent(doc.docId)}/export`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ document: doc }),
    }
  );
  if (!res.ok) {
    throw new Error(`Failed to export PDF (${res.status})`);
  }
  return res.blob();
}

export async function listAssets(
  kind?: "image" | "signature" | "pdf_page"
): Promise<AssetItem[]> {
  const query = kind ? `?kind=${encodeURIComponent(kind)}` : "";
  const data = await apiFetch<{ assets: AssetItem[] }>(`/api/assets${query}`);
  return data.assets;
}

export async function uploadAssetFile(
  file: File,
  kind: "image" | "signature" = "image"
): Promise<AssetItem> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("kind", kind);
  const data = await apiFetch<{ asset: AssetItem }>("/api/assets/upload", {
    method: "POST",
    body: formData,
  });
  return data.asset;
}

export async function uploadAssetDataUrl(payload: {
  dataUrl: string;
  name: string;
  kind: "image" | "signature" | "pdf_page";
}): Promise<AssetItem> {
  const data = await apiFetch<{ asset: AssetItem }>("/api/assets/upload", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.asset;
}

export async function deleteAsset(assetId: string): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/assets/${encodeURIComponent(assetId)}`, {
    method: "DELETE",
  });
}
