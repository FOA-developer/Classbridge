import { PandaFace } from "@/components/panda/Panda";
import { AuthTopBar } from "./AuthTopBar";

/** Focused, single-column auth pages: no site chrome, panda as the hero, one clear action. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <AuthTopBar />
      <main className="mx-auto w-full max-w-[26rem] px-4 pt-2 pb-16">
        <div className="mb-2 flex justify-center">
          <PandaFace size={84} mood="happy" />
        </div>
        <div className="animate-rise">{children}</div>
      </main>
    </div>
  );
}
