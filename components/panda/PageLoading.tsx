import { PandaLoader } from "./PandaLoader";

/** Full-area loading state for route segments (used by loading.tsx files). */
export function PageLoading() {
  return (
    <div className="grid min-h-[60dvh] place-items-center py-10">
      <PandaLoader size={190} />
    </div>
  );
}
