import Link from "next/link";
import { Logo } from "@/components/Logo";
import { PandaFace } from "@/components/panda/Panda";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-start justify-center bg-gradient-to-b from-maroon-soft to-paper px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/"><Logo /></Link>
          <PandaFace size={56} mood="happy" />
        </div>
        <div className="card p-6">{children}</div>
      </div>
    </main>
  );
}
