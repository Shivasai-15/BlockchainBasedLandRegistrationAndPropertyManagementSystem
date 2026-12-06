import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { apiBaseUrl, responseError } from "./api";
import {
  CloseIcon,
  DownloadIcon,
  EyeIcon,
  FileTextIcon,
  LockIcon,
  RefreshIcon,
  UploadCloudIcon,
} from "./components/Icons";
import { ApplicationStatusBadge } from "./components/StatusBadge";
import { AlertBanner, CopyValueButton, EmptyState } from "./components/UI";
import type { ApplicationStatus, DocumentType, PropertyDocument } from "./types";

export type { PropertyDocument };

type DocumentProperty = {
  id: string;
  title: string;
  application_status: ApplicationStatus;
  documents: PropertyDocument[];
};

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
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }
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
      if (!response.ok) {
        throw new Error(await responseError(response, "Unable to load properties."));
      }
      setProperties((await response.json()) as DocumentProperty[]);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load properties.");
    }
  }, [token]);

  useEffect(() => {
    const onPropertiesUpdated = () => {
      void loadProperties();
    };
    window.addEventListener("land-registry-properties-updated", onPropertiesUpdated);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadProperties();
    return () =>
      window.removeEventListener("land-registry-properties-updated", onPropertiesUpdated);
  }, [loadProperties]);

  return (
    <section className="mt-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2 text-xs font-medium text-emerald-950">
          <LockIcon size={14} className="text-emerald-700" />
          <span>All deeds are AES-256-GCM encrypted before IPFS upload and verified on download.</span>
        </div>
        <button
          type="button"
          onClick={() => void loadProperties()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
        >
          <RefreshIcon size={14} />
          <span>Refresh properties</span>
        </button>
      </div>

      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {properties.length === 0 && !error ? (
        <EmptyState
          icon={<FileTextIcon size={22} />}
          title="No properties available yet"
          description="Create a draft property first, then upload your encrypted deeds and supporting PDFs or scans here."
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {properties.map((property) => (
            <CitizenPropertyDocuments
              key={property.id}
              property={property}
              token={token}
              onUploaded={loadProperties}
              onError={setError}
            />
          ))}
        </div>
      )}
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
  const canUpload =
    property.application_status === "draft" || property.application_status === "submitted";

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
      if (!response.ok) {
        throw new Error(await responseError(response, "Document upload failed."));
      }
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
    <article className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900">{property.title}</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {property.documents.length} encrypted document(s) attached
          </p>
        </div>
        <ApplicationStatusBadge status={property.application_status} />
      </div>

      <DocumentList documents={property.documents} token={token} />

      {canUpload ? (
        <form onSubmit={upload} className="mt-5 space-y-4 border-t border-slate-100 pt-5">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-900">Upload supporting document</h4>
            <span className="text-[11px] text-slate-500">
              <span className="font-bold text-rose-600">*</span> Required
            </span>
          </div>
          <label className="block text-sm font-semibold text-slate-800">
            Document type <span className="text-rose-600">*</span>
            <select
              name="document_type"
              required
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm transition focus:border-emerald-600 focus:outline-none"
            >
              {documentTypes.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-semibold text-slate-800">
            Supporting file <span className="text-rose-600">*</span>
            <span className="mt-1.5 flex cursor-pointer items-center gap-3.5 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/80 p-4 transition hover:border-emerald-500 hover:bg-emerald-50/50 focus-within:ring-2 focus-within:ring-emerald-600">
              <input
                name="uploaded_file"
                type="file"
                required
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                className="sr-only"
                onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
              />
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-emerald-700 shadow-2xs ring-1 ring-slate-200">
                <UploadCloudIcon size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-slate-800">
                  {selectedFile ? selectedFile.name : "Choose PDF, JPEG, or PNG"}
                </span>
                <span className="mt-0.5 block text-xs font-normal text-slate-500">
                  {selectedFile
                    ? `${formatFileSize(selectedFile.size)} selected · ready to encrypt`
                    : "Click to browse your device (max 10 MB)"}
                </span>
              </span>
            </span>
          </label>

          <button
            type="submit"
            disabled={uploading}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-900 disabled:opacity-60"
          >
            <LockIcon size={14} />
            <span>{uploading ? "Encrypting & uploading..." : "Encrypt & upload to IPFS"}</span>
          </button>
        </form>
      ) : (
        <p className="mt-5 rounded-xl border border-slate-200/70 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
          Document uploads are locked because this application has received a final decision.
        </p>
      )}
    </article>
  );
}

export function DocumentList({
  documents,
  token,
}: {
  documents: PropertyDocument[];
  token: string;
}) {
  const [preview, setPreview] = useState<{
    url: string;
    mimeType: string;
    filename: string;
  } | null>(null);
  const [loadingId, setLoadingId] = useState("");
  const [error, setError] = useState("");

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview.url);
    },
    [preview],
  );

  async function viewDocument(document: PropertyDocument) {
    setError("");
    setLoadingId(document.id);
    try {
      const response = await fetch(`${apiBaseUrl}/documents/${document.id}/content`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        throw new Error(await responseError(response, "Unable to retrieve document."));
      }
      const url = URL.createObjectURL(await response.blob());
      setPreview({
        url,
        mimeType: document.mime_type,
        filename: document.original_filename,
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to retrieve document.");
    } finally {
      setLoadingId("");
    }
  }

  return (
    <div className="mt-4">
      {documents.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-500">
          No supporting documents uploaded yet.
        </p>
      ) : (
        <ul className="space-y-3">
          {documents.map((document) => (
            <li
              key={document.id}
              className="rounded-xl border border-slate-200/75 bg-slate-50/75 p-3.5 text-sm transition hover:border-slate-300"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2.5">
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-emerald-700 ring-1 ring-slate-200">
                    <FileTextIcon size={15} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900">{document.original_filename}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatDocumentType(document.document_type)} · {formatFileSize(document.size_bytes)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={loadingId === document.id}
                  onClick={() => void viewDocument(document)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-700/30 bg-white px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-800 hover:text-white disabled:opacity-60"
                >
                  <EyeIcon size={13} />
                  <span>{loadingId === document.id ? "Decrypting..." : "Verify & view"}</span>
                </button>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 ring-1 ring-slate-200/70">
                <p className="min-w-0 flex-1 truncate font-mono text-[11px] text-slate-600">
                  SHA-256: {document.encrypted_document_hash}
                </p>
                <CopyValueButton value={document.encrypted_document_hash} label="Hash" />
              </div>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <div className="mt-3">
          <AlertBanner tone="error">{error}</AlertBanner>
        </div>
      )}
      {preview && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-950/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={preview.filename}
        >
          <section className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <FileTextIcon size={18} className="text-emerald-700" />
                <h3 className="truncate text-sm font-bold text-slate-900">{preview.filename}</h3>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={preview.url}
                  download={preview.filename}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-900"
                >
                  <DownloadIcon size={13} />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreview(null)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  <CloseIcon size={14} />
                  <span>Close</span>
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-slate-100 p-4">
              {preview.mimeType === "application/pdf" ? (
                <iframe
                  title={preview.filename}
                  src={preview.url}
                  className="min-h-[68vh] w-full rounded-xl bg-white"
                />
              ) : (
                <img
                  src={preview.url}
                  alt={preview.filename}
                  className="mx-auto max-h-[75vh] max-w-full rounded-xl object-contain shadow-sm"
                />
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
