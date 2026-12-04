import { SignOut } from "@phosphor-icons/react/dist/ssr/SignOut";
import { signOutAction } from "@/app/(auth)/actions";

/** Sidebar footer for adult areas: who's signed in + sign out. */
export function AccountFooter({ name, detail }: { name: string; detail?: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-raised p-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-maroon text-sm font-black text-white" aria-hidden>
        {name.trim().slice(0, 1).toUpperCase()}
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate font-black">{name}</span>
        {detail && <span className="block truncate text-xs font-bold text-muted">{detail}</span>}
      </span>
      <form action={signOutAction}>
        <button className="grid h-10 w-10 place-items-center rounded-xl text-muted transition-colors duration-150 hover:bg-card hover:text-ink" aria-label="Sign out" title="Sign out">
          <SignOut size={20} weight="bold" aria-hidden />
        </button>
      </form>
    </div>
  );
}
