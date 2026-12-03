import { PandaFace } from "@/components/panda/Panda";

export default function Loading() {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center" role="status" aria-live="polite">
      <PandaFace mood="thinking" size={120} />
      <p className="text-lg font-bold text-muted">Getting your lesson ready… · Ana shiryawa… · Ó ń múra… · Ọ na-akwado… · Kuyalungiswa…</p>
    </div>
  );
}
