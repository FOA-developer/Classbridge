import { File } from "@phosphor-icons/react/dist/ssr/File";
import { FileDoc } from "@phosphor-icons/react/dist/ssr/FileDoc";
import { FileImage } from "@phosphor-icons/react/dist/ssr/FileImage";
import { FilePdf } from "@phosphor-icons/react/dist/ssr/FilePdf";
import { FilePpt } from "@phosphor-icons/react/dist/ssr/FilePpt";
import { FileAudio } from "@phosphor-icons/react/dist/ssr/FileAudio";
import { FileVideo } from "@phosphor-icons/react/dist/ssr/FileVideo";
import { FileText } from "@phosphor-icons/react/dist/ssr/FileText";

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
