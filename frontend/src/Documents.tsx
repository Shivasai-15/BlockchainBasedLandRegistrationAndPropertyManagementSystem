import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { responseError } from "./api";

type DocumentType =
  | "sale_deed"
  | "title_deed"
  | "encumbrance_certificate"
  | "tax_receipt"
  | "survey_map"
  | "identity_document"
  | "other";

export type PropertyDocument = {
  id: string;
  property_id: string;
  document_type: DocumentType;
  original_filename: string;
  mime_type: string;
  size_bytes: number;
  ipfs_cid: string;
  encrypted_document_hash: string;
  uploaded_at: string;
};

type DocumentProperty = {
  id: string;
  title: string;
  application_status: "draft" | "submitted" | "approved" | "rejected";
  documents: PropertyDocument[];
};

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api/v1";
const documentTypes: { value: DocumentType; label: string }[] = [
  { value: "sale_deed", label: "Sale deed" },
  { value: "title_deed", label: "Title deed" },
  { value: "encumbrance_certificate", label: "Encumbrance certificate" },
  { value: "tax_receipt", label: "Tax receipt" },
  { value: "survey_map", label: "Survey map" },
  { value: "identity_document", label: "Identity document" },
  { value: "other", label: "Other supporting document" },
];

function formatDocumentType(value: DocumentType): string {
  return documentTypes.find((item) => item.value === value)?.label ?? value;
}

function formatFileSize(size: number): string {
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

export function CitizenDocuments({ token }: { token: string }) {
  const [properties, setProperties] = useState<DocumentProperty[]>([]);
  const [error, setError] = useState("");

  const loadProperties = useCallback(async () => {
    try {
      const response = await fetch(`${apiBaseUrl}/properties`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(await responseError(response, "Unable to load properties."));
      setProperties(await response.json() as DocumentProperty[]);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load properties.");
    }
  }, [token]);

  useEffect(() => {
    const onPropertiesUpdated = () => { void loadProperties(); };
    window.addEventListener("land-registry-properties-updated", onPropertiesUpdated);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadProperties();
    return () => window.removeEventListener("land-registry-properties-updated", onPropertiesUpdated);
  }, [loadProperties]);

  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Property documents</h2>
          <p className="mt-2 text-slate-600">Upload supporting records; files are encrypted before they reach IPFS.</p>
        </div>
        <button onClick={() => void loadProperties()} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold">
          Refresh properties
        </button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {properties.map((property) => (
          <CitizenPropertyDocuments
            key={property.id}
            property={property}
            token={token}
            onUploaded={loadProperties}
            onError={setError}
          />
        ))}
        {properties.length === 0 && !error && (
          <p className="rounded-xl bg-white p-5 text-slate-600 shadow-sm">Create a property to attach documents.</p>
        )}
      </div>
    </section>
  );
}

function CitizenPropertyDocuments({
  property,
  token,
  onUploaded,
  onError,
}: {
  property: DocumentProperty;
  token: string;
  onUploaded: () => Promise<void>;
  onError: (message: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const canUpload = property.application_status === "draft" || property.application_status === "submitted";

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onError("");
    setUploading(true);
    const formElement = event.currentTarget;
    try {
      const form = new FormData(formElement);
      const response = await fetch(`${apiBaseUrl}/properties/${property.id}/documents`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      if (!response.ok) throw new Error(await responseError(response, "Document upload failed."));
      formElement.reset();
      setSelectedFile(null);
      await onUploaded();
    } catch (reason) {
      onError(reason instanceof Error ? reason.message : "Document upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <article className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <h3 className="font-bold">{property.title}</h3>
      <DocumentList documents={property.documents} token={token} />
      {canUpload && (
        <form onSubmit={upload} className="mt-5 space-y-3 border-t border-slate-200 pt-4">
          <p className="text-xs text-slate-500">Fields marked <span className="font-bold text-red-700">*</span> are required.</p>
          <label className="block text-sm font-semibold">
            Document type <span className="text-red-700">*</span>
            <select name="document_type" required className="mt-1.5 w-full rounded-lg border border-slate-300 p-2.5">
              {documentTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Supporting document <span className="text-red-700">*</span>
            <span className="mt-1.5 flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 transition hover:border-emerald-500 hover:bg-emerald-50 focus-within:ring-2 focus-within:ring-emerald-600">
              <input
                name="uploaded_file"
                type="file"
                required
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                className="sr-only"
                onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
              />
              <span className="shrink-0 rounded-lg bg-white px-3 py-2 text-sm font-bold text-emerald-800 shadow-sm">
                Choose file
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-slate-800">
                  {selectedFile ? selectedFile.name : "No file selected"}
                </span>
                <span className="mt-0.5 block text-xs font-normal text-slate-500">
                  {selectedFile
                    ? `${formatFileSize(selectedFile.size)} selected`
                    : "Click here to browse your files"}
                </span>
              </span>
            </span>
            <span className="mt-2 block text-xs font-normal text-slate-500">
              PDF, JPEG, or PNG - maximum 10 MB
            </span>
          </label>
          <button disabled={uploading} className="rounded-lg bg-emerald-700 px-4 py-2 font-bold text-white disabled:opacity-60">
            {uploading ? "Encrypting and uploading..." : "Upload document"}
          </button>
        </form>
      )}
    </article>
  );
}

export function DocumentList({ documents, token }: { documents: PropertyDocument[]; token: string }) {
  const [preview, setPreview] = useState<{ url: string; mimeType: string; filename: string } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview.url);
  }, [preview]);

  async function viewDocument(document: PropertyDocument) {
    setError("");
    try {
      const response = await fetch(`${apiBaseUrl}/documents/${document.id}/content`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(await responseError(response, "Unable to retrieve document."));
      const url = URL.createObjectURL(await response.blob());
      setPreview({ url, mimeType: document.mime_type, filename: document.original_filename });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to retrieve document.");
    }
  }

  return (
    <div className="mt-4">
      {documents.length === 0 ? (
        <p className="text-sm text-slate-600">No documents uploaded.</p>
      ) : (
        <ul className="space-y-3">
          {documents.map((document) => (
            <li key={document.id} className="rounded-lg bg-slate-50 p-3 text-sm">
              <p className="font-semibold">{document.original_filename}</p>
              <p className="mt-1 text-slate-600">
                {formatDocumentType(document.document_type)} · {formatFileSize(document.size_bytes)}
              </p>
              <p className="mt-1 break-all font-mono text-xs text-slate-500">
                Encrypted SHA-256: {document.encrypted_document_hash}
              </p>
              <button onClick={() => void viewDocument(document)} className="mt-2 font-semibold text-emerald-800 underline">
                Verify, decrypt and view
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      {preview && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/70 p-4" role="dialog" aria-modal="true" aria-label={preview.filename}>
          <section className="flex max-h-[90vh] w-full max-w-5xl flex-col rounded-xl bg-white p-4">
            <div className="mb-3 flex items-center justify-between gap-4">
              <h3 className="truncate font-bold">{preview.filename}</h3>
              <div className="flex shrink-0 gap-3">
                <a href={preview.url} download={preview.filename} className="font-semibold text-emerald-800 underline">Download</a>
                <button onClick={() => setPreview(null)} className="font-semibold text-slate-700 underline">Close</button>
              </div>
            </div>
            {preview.mimeType === "application/pdf" ? (
              <iframe title={preview.filename} src={preview.url} className="min-h-[65vh] w-full" />
            ) : (
              <img src={preview.url} alt={preview.filename} className="max-h-[75vh] max-w-full self-center object-contain" />
            )}
          </section>
        </div>
      )}
    </div>
  );
}
