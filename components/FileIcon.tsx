import { File, FileDoc, FileImage, FilePdf, FilePpt, FileAudio, FileVideo, FileText } from "@phosphor-icons/react/dist/ssr";

/** Phosphor icon for a material's file type. */
export function FileIcon({ mime, size = 22, className = "" }: { mime: string | null | undefined; size?: number; className?: string }) {
  const m = mime ?? "";
  const Ico = m === "application/pdf" ? FilePdf
    : m.startsWith("image/") ? FileImage
    : m.startsWith("audio/") ? FileAudio
    : m.startsWith("video/") ? FileVideo
    : m.includes("presentation") || m.includes("powerpoint") ? FilePpt
    : m.includes("word") ? FileDoc
    : m.startsWith("text/") ? FileText
    : File;
  return <Ico size={size} weight="duotone" className={`shrink-0 ${className}`} aria-hidden />;
}
