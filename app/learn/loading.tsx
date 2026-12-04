import { PandaLoader } from "@/components/panda/PandaLoader";

/** Learner pages: the panda's "getting ready" line rotates through every MVP language. */
const READY = [
  { text: "Loading… good things take time", lang: "en" },
  { text: "Ana shiryawa…", lang: "ha" },
  { text: "Ó ń múra sílẹ̀…", lang: "yo" },
  { text: "Ọ na-akwado…", lang: "ig" },
  { text: "Kuyalungiswa…", lang: "ss" },
];

export default function Loading() {
  return (
    <div className="grid min-h-[60dvh] place-items-center py-10">
      <PandaLoader size={190} messages={READY} />
    </div>
  );
}
