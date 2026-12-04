import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { Books } from "@phosphor-icons/react/dist/ssr/Books";
import { ChalkboardTeacher } from "@phosphor-icons/react/dist/ssr/ChalkboardTeacher";
import { DeviceMobile } from "@phosphor-icons/react/dist/ssr/DeviceMobile";
import { HandHeart } from "@phosphor-icons/react/dist/ssr/HandHeart";
import { CloudArrowDown } from "@phosphor-icons/react/dist/ssr/CloudArrowDown";
import { Target } from "@phosphor-icons/react/dist/ssr/Target";
import { Translate } from "@phosphor-icons/react/dist/ssr/Translate";
import { UsersThree } from "@phosphor-icons/react/dist/ssr/UsersThree";
import { SiteHeader } from "@/components/SiteHeader";
import { PandaFace } from "@/components/panda/Panda";
import { HeroPanda } from "@/components/panda/HeroPanda";
import { COUNTRIES, LANGUAGES } from "@/lib/curriculum/seed-data";
import { SiteFooter } from "@/components/SiteFooter";

/** The accessibility promise. Every answer must stay true to what the product actually does. */
const BARRIERS = [
  {
    barrier: "Lessons and tutoring cost money many families don't have.",
    answer: "Every family can start on the Free plan, with no card needed. Teachers always use ClassBridge free.",
    icon: HandHeart,
  },
  {
    barrier: "Most learning is only in English, not the language spoken at home.",
    answer: "Children learn in Hausa, Yorùbá, Igbo, siSwati or English, with more languages on the way, on every plan.",
    icon: Translate,
  },
  {
    barrier: "Data is expensive and the internet comes and goes.",
    answer: "Save lessons once and keep learning offline. Progress syncs when the phone is back online.",
    icon: CloudArrowDown,
  },
  {
    barrier: "Many families share one phone and have no computer.",
    answer: "It runs in the phone's web browser with nothing to install. Each child gets their own profile, and a parent PIN keeps settings safe.",
    icon: DeviceMobile,
  },
  {
    barrier: "Learning apps rarely follow African school curricula.",
    answer: "Lessons follow the national curricula of Nigeria, Tanzania, Rwanda, Eswatini and Somalia, and local teachers publish their own.",
    icon: Books,
  },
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
              Good learning,
              <br />
              <span className="text-maroon-ink">within every child&apos;s reach.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
              A child&apos;s education shouldn&apos;t depend on money, language, internet or where they live. ClassBridge is free to start,
              teaches in the child&apos;s own language, follows their country&apos;s curriculum and works offline on the phone the family
              already has.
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
            <p className="mt-4 text-sm font-bold text-muted">Free for every family · Works offline · No app download needed</p>
          </div>

          <HeroPanda />
        </section>

        {/* The main aim: access. Each barrier a child faces, and how ClassBridge removes it. */}
        <section aria-labelledby="access" className="bg-maroon py-20 text-white md:py-28">
          <div className="mx-auto max-w-6xl px-4">
            <h2 id="access" className="max-w-3xl text-3xl font-black md:text-[2.75rem] md:leading-[1.1]">
              We&apos;re here to make education accessible to every child.
            </h2>
            <p className="mt-4 max-w-2xl text-lg text-white/90">
              Too many children miss out on learning for reasons that have nothing to do with how bright they are. These are the barriers
              ClassBridge is built to remove.
            </p>
            <ol className="stagger mt-12 divide-y divide-white/20 border-y border-white/20">
              {BARRIERS.map((b, i) => (
                <li key={b.barrier} className="grid gap-3 py-7 md:grid-cols-[4rem_1fr_1.2fr] md:gap-8">
                  <span className="font-mono text-sm font-bold text-white/75" aria-hidden>0{i + 1}</span>
                  <p className="text-xl leading-snug font-black">{b.barrier}</p>
                  <p className="flex gap-3 text-lg leading-relaxed text-white/90">
                    <b.icon size={26} weight="fill" className="mt-0.5 shrink-0 text-gold" aria-hidden />
                    <span>{b.answer}</span>
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Bento: what makes ClassBridge different */}
        <section className="border-b border-line bg-raised/60 py-20 md:py-28">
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
            <div className="relative overflow-hidden rounded-[calc(2rem-0.375rem)] bg-green px-6 py-14 text-center text-white md:py-20">
              <div className="mx-auto flex justify-center"><PandaFace mood="happy" size={96} grounded={false} /></div>
              <h2 className="mt-4 text-3xl font-black md:text-[2.5rem]">Every child deserves the chance to learn.</h2>
              <p className="mx-auto mt-3 max-w-xl text-white">
                Start free today. No card, no app download, and lessons in your child&apos;s own language.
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
