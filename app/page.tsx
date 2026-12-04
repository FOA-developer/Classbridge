import Link from "next/link";
import {
  ArrowRight,
  ChalkboardTeacher,
  Check,
  CloudArrowDown,
  Lock,
  Star,
  Target,
  Translate,
  UsersThree,
} from "@phosphor-icons/react/dist/ssr";
import { SiteHeader } from "@/components/SiteHeader";
import { PandaFace } from "@/components/panda/Panda";
import { COUNTRIES, LANGUAGES } from "@/lib/curriculum/seed-data";
import { SiteFooter } from "@/components/SiteFooter";

const GREETINGS = [
  { word: "Sannu!", lang: "Hausa" },
  { word: "Báwo ni!", lang: "Yorùbá" },
  { word: "Ndewo!", lang: "Igbo" },
  { word: "Sawubona!", lang: "siSwati" },
];

export default function Home() {
  const active = LANGUAGES.filter((l) => l.status !== "planned");
  const planned = LANGUAGES.filter((l) => l.status === "planned");
  return (
    <>
      <SiteHeader />
      <main>
        {/* Hero: editorial split. Message left, a live-looking lesson path right. */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-14 pb-20 md:grid-cols-[1.15fr_1fr] md:pt-20 md:pb-28">
          <div className="animate-rise">
            <h1 className="text-[2.6rem] leading-[1.02] font-black tracking-[-0.03em] md:text-[4rem]">
              Every child,
              <br />
              <span className="text-maroon-ink">their curriculum,</span>
              <br />
              their language.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
              Short, friendly lessons from Nigeria, Tanzania, Rwanda, Eswatini and Somalia&apos;s curricula, with a panda study buddy, and
              parents and teachers following along.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/signup?role=parent" className="btn-primary group pr-3">
                Start free
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/15 transition-transform duration-200 ease-out group-hover:translate-x-0.5">
                  <ArrowRight size={18} weight="bold" aria-hidden />
                </span>
              </Link>
              <Link href="/signup?role=teacher" className="btn-ghost">I&apos;m a teacher</Link>
            </div>
            <p className="mt-4 text-sm text-muted">Free plan for every family · Teachers always free</p>
          </div>

          <LessonPathPreview />
        </section>

        {/* Bento: what makes ClassBridge different */}
        <section className="border-y border-line bg-card/60 py-20 md:py-28">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="max-w-2xl text-3xl font-black md:text-[2.5rem] md:leading-tight">Built for learners, families and teachers across Africa.</h2>
            <div className="stagger mt-12 grid gap-4 md:grid-cols-6">
              <article className="card p-7 md:col-span-4 md:row-span-2">
                <IconBadge tone="maroon"><Translate size={26} weight="duotone" aria-hidden /></IconBadge>
                <h3 className="mt-5 text-2xl font-black">Learn in your own language</h3>
                <p className="mt-2 max-w-md text-muted">Every lesson, hint and explanation in the child&apos;s language, on every plan, including Free.</p>
                <ul className="mt-6 flex flex-wrap gap-2" aria-label="Languages">
                  {active.map((l) => (
                    <li key={l.code} className="chip bg-green-soft px-3 py-1.5 text-sm text-green-ink">{l.native_name}</li>
                  ))}
                  {planned.slice(0, 6).map((l) => (
                    <li key={l.code} className="chip bg-raised px-3 py-1.5 text-sm text-muted">{l.native_name} · soon</li>
                  ))}
                  <li className="chip bg-raised px-3 py-1.5 text-sm text-muted">+{planned.length - 6} more</li>
                </ul>
              </article>
              <Feature tone="gold" icon={<Target size={22} weight="fill" aria-hidden />} title="At each child's pace">
                Practice shows what they&apos;ve mastered and what needs another look.
              </Feature>
              <Feature tone="green" icon={<CloudArrowDown size={22} weight="fill" aria-hidden />} title="Works offline">
                Save lessons and learn without data. Progress syncs later.
              </Feature>
              <Feature tone="brown" className="md:col-span-3" icon={<ChalkboardTeacher size={22} weight="fill" aria-hidden />} title="Teachers publish for everyone">
                Teachers share curricula, lessons and worksheets. Any child can add them, and schools can unlock everything.
              </Feature>
              <Feature tone="maroon" className="md:col-span-3" icon={<UsersThree size={22} weight="fill" aria-hidden />} title="One family, many learners">
                Each child has their own profile and panda. Parents get simple updates and reminders.
              </Feature>
            </div>
          </div>
        </section>

        {/* Countries */}
        <section className="mx-auto max-w-6xl px-4 py-20 md:py-28">
          <h2 className="text-3xl font-black md:text-[2.5rem]">Five countries. Their own curricula.</h2>
          <p className="mt-3 max-w-2xl text-muted">Learners follow their country&apos;s curriculum and can switch to explore another&apos;s.</p>
          <ol className="stagger mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {COUNTRIES.map((c, i) => (
              <li key={c.code} className="card flex flex-col gap-3 p-5">
                <span className="font-mono text-xs font-bold text-muted">0{i + 1}</span>
                <span className="text-lg font-black">{c.name}</span>
                <span className="text-xs leading-snug text-muted">{c.curriculum_name}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* Closing CTA */}
        <section className="px-4 pb-24">
          <div className="shell mx-auto max-w-6xl">
            <div className="relative overflow-hidden rounded-[calc(2rem-0.375rem)] bg-maroon px-6 py-14 text-center text-white md:py-20">
              <div className="mx-auto flex justify-center"><PandaFace mood="happy" size={96} grounded={false} /></div>
              <h2 className="mt-4 text-3xl font-black md:text-[2.5rem]">Ready when your child is.</h2>
              <p className="mx-auto mt-3 max-w-xl text-white/85">
                Start on the Free plan. Upgrade to Individual, Family or School when you&apos;re ready.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/signup" className="btn-gold">Create free account</Link>
                <Link href="/pricing" className="btn min-h-12 border-2 border-white/30 text-white [--edge:rgb(0_0_0/0.25)] hover:bg-white/10">See plans</Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

/** Illustrative lesson path: what a child sees, in miniature. Decorative. */
function LessonPathPreview() {
  const nodes = [
    { x: "left-[38%]", state: "done" },
    { x: "left-[52%]", state: "done" },
    { x: "left-[40%]", state: "current" },
    { x: "left-[26%]", state: "locked" },
  ] as const;
  return (
    <div className="animate-pop relative mx-auto w-full max-w-md" aria-hidden>
      <div className="shell">
        <div className="shell-core relative h-[26rem] overflow-hidden p-0">
          <div className="m-3 rounded-2xl bg-green px-4 py-3 text-white" data-press style={{ "--depth": "4px", "--edge": "var(--cb-green-edge)" } as React.CSSProperties}>
            <div className="text-[11px] font-extrabold tracking-[0.12em] text-white/80 uppercase">Mathematics · Term 1</div>
            <div className="text-lg font-black">Fractions</div>
          </div>
          {nodes.map((n, i) => (
            <span key={i} className={`absolute ${n.x}`} style={{ top: `${6.5 + i * 4.6}rem` }}>
              <PathDot state={n.state} />
            </span>
          ))}
          <div className="absolute right-6 bottom-20 flex flex-col items-end gap-2">
            <div className="rounded-2xl rounded-br-md border-2 border-line bg-card px-3 py-2 text-sm font-bold">
              {GREETINGS.map((g) => g.word).join(" ")}
            </div>
            <PandaFace mood="happy" size={110} />
          </div>
        </div>
      </div>
    </div>
  );
}

function PathDot({ state }: { state: "done" | "current" | "locked" }) {
  if (state === "locked")
    return (
      <span className="grid h-16 w-16 place-items-center rounded-full bg-raised text-muted" data-press style={{ "--depth": "6px", "--edge": "var(--cb-line-strong)" } as React.CSSProperties}>
        <Lock size={26} weight="fill" />
      </span>
    );
  const current = state === "current";
  return (
    <span
      className={`grid h-16 w-16 place-items-center rounded-full text-white ${current ? "bg-gold text-on-gold ring-4 ring-gold/30" : "bg-maroon"}`}
      data-press style={{ "--depth": "6px", "--edge": current ? "var(--cb-gold-edge)" : "var(--cb-maroon-edge)" } as React.CSSProperties}
    >
      {current ? <Star size={28} weight="fill" /> : <Check size={28} weight="bold" />}
    </span>
  );
}

type Tone = "maroon" | "green" | "gold" | "brown";
const TONE: Record<Tone, string> = {
  maroon: "bg-maroon-soft text-maroon-ink",
  green: "bg-green-soft text-green-ink",
  gold: "bg-gold-soft text-gold-ink",
  brown: "bg-brown-soft text-brown-ink",
};

const TONE_INK: Record<Tone, string> = { maroon: "text-maroon-ink", green: "text-green-ink", gold: "text-gold-ink", brown: "text-brown-ink" };

function IconBadge({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return <span className={`grid h-12 w-12 place-items-center rounded-2xl ${TONE[tone]}`}>{children}</span>;
}

function Feature({ tone, icon, title, children, className = "md:col-span-2" }: { tone: Tone; icon: React.ReactNode; title: string; children: React.ReactNode; className?: string }) {
  return (
    <article className={`card p-7 ${className}`}>
      <h3 className={`flex items-center gap-2 text-lg font-black ${TONE_INK[tone]}`}>{icon}<span className="text-ink">{title}</span></h3>
      <p className="mt-1.5 text-muted">{children}</p>
    </article>
  );
}
