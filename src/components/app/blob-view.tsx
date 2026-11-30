import { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import { getBlobType, getBlobUrl } from "@/lib/pro/blobs";

/** Object URL for a stored file, or null while loading / when missing. */
export function useBlobUrl(id?: string) {
  const [url, setUrl] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setUrl(null);
    if (id)
      void Promise.all([getBlobUrl(id), getBlobType(id)]).then(([u, t]) => {
        if (live) {
          setUrl(u);
          setType(t);
        }
      });
    return () => {
      live = false;
    };
  }, [id]);
  return { url, type };
}

export function BlobImage({
  id,
  fallback,
  alt,
  className,
}: {
  id?: string | undefined;
  fallback?: string;
  alt: string;
  className?: string;
}) {
  const { url } = useBlobUrl(id);
  const src = url ?? fallback;
  if (!src) return null;
  return <img src={src} alt={alt} className={className} />;
}

/** Preview of an uploaded document: image, PDF or video. */
export function BlobPreview({ id, name }: { id?: string | undefined; name: string }) {
  const { url, type } = useBlobUrl(id);
  if (!id)
    return <p className="text-[12px] text-muted-foreground">No file stored on this device.</p>;
  if (!url) return <p className="text-[12px] text-muted-foreground">Loading file…</p>;
  if (type?.startsWith("image/"))
    return (
      <img src={url} alt={name} className="max-h-72 w-full rounded-xl object-contain bg-muted" />
    );
  if (type?.startsWith("video/"))
    return <video src={url} controls className="w-full rounded-xl bg-black" />;
  if (type === "application/pdf")
    return <iframe src={url} title={name} className="h-72 w-full rounded-xl bg-muted" />;
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-2 text-[13px] font-semibold text-primary"
    >
      <FileText className="h-4 w-4" /> Open file
    </a>
  );
}
