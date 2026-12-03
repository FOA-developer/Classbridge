import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { PandaFace } from "@/components/panda/Panda";
import { COUNTRIES, LANGUAGES } from "@/lib/curriculum/seed-data";
import { SiteFooter } from "@/components/SiteFooter";

const FEATURES = [
  { icon: "🗣️", title: "Learn in your language", body: "Lessons and explanations in English, Hausa, Yorùbá, Igbo and siSwati, and more languages are on the way." },
  { icon: "🎯", title: "At each child's own pace", body: "Lessons match the child's class level. Practice shows what they've mastered and what needs another look." },
  { icon: "🐼", title: "A panda study buddy", body: "Every child names their own panda. It cheers them on and guides them through each activity." },
  { icon: "👨‍👩‍👧", title: "One family, many profiles", body: "Each child gets their own profile and progress record. Parents see simple updates and can set reminders." },
  { icon: "🧑🏾‍🏫", title: "Teachers stay in charge", body: "Teachers paste their curriculum, link their class with a code, and see who needs extra support." },
  { icon: "📶", title: "Works offline too", body: "Save lessons on the device and learn without internet. Progress syncs when you're back online." },
];

export default function Home() {
  const active = LANGUAGES.filter((l) => l.status !== "planned");
  const planned = LANGUAGES.filter((l) => l.status === "planned");
  return (
    <>
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden bg-gradient-to-b from-maroon-soft to-paper">
          <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-14 md:grid-cols-[1.2fr_1fr] md:py-20">
            <div>
              <p className="chip mb-4 bg-gold-soft text-brown">Nigeria · Tanzania · Rwanda · Eswatini · Somalia</p>
              <h1 className="text-4xl font-black leading-tight text-ink md:text-6xl">
                Connecting every child to <span className="text-maroon">better learning</span>.
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted">
                ClassBridge gives primary and secondary school children personalised lessons from their country&apos;s curriculum,
                in a language they understand, with parents and teachers following along.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/signup?role=parent" className="btn-primary text-lg">Start as a parent</Link>
                <Link href="/signup?role=teacher" className="btn-ghost text-lg">I&apos;m a teacher</Link>
              </div>
              <p className="mt-3 text-sm text-muted">Plans from ₦900/month · Teachers join free</p>
            </div>
            <div className="flex justify-center">
              <div className="relative">
                <div className="absolute -inset-6 rounded-full bg-gold-soft blur-2xl" aria-hidden />
                <div className="relative flex flex-col items-center gap-3 rounded-[2.5rem] border-2 border-line bg-white p-8 shadow-sm">
                  <PandaFace mood="happy" size={180} />
                  <div className="rounded-2xl bg-green-soft px-4 py-2 text-center font-bold text-green">
                    &ldquo;Sannu! Báwo! Ndewo! Sawubona!&rdquo;
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14">
          <h2 className="text-3xl font-black">Built for learners, parents and teachers</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="card">
                <div className="text-3xl" aria-hidden>{f.icon}</div>
                <h3 className="mt-2 text-lg font-extrabold">{f.title}</h3>
                <p className="mt-1 text-muted">{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white py-14">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-3xl font-black">Five countries. Their own curricula.</h2>
            <p className="mt-2 max-w-2xl text-muted">
              Pick your country to follow its curriculum. You can switch to see another country&apos;s too.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {COUNTRIES.map((c) => (
                <div key={c.code} className="rounded-2xl border border-line bg-paper p-4">
                  <div className="font-extrabold">{c.name}</div>
                  <div className="text-xs text-muted">{c.curriculum_name}</div>
                </div>
              ))}
            </div>
            <h3 className="mt-10 text-xl font-extrabold">Languages</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {active.map((l) => (
                <span key={l.code} className="chip bg-green-soft px-3 py-1 text-sm text-green">{l.native_name}</span>
              ))}
              {planned.slice(0, 10).map((l) => (
                <span key={l.code} className="chip bg-brown-soft px-3 py-1 text-sm text-brown">{l.native_name} · soon</span>
              ))}
              <span className="chip bg-brown-soft px-3 py-1 text-sm text-brown">+{planned.length - 10} more coming</span>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14 text-center">
          <h2 className="text-3xl font-black">Ready to start learning?</h2>
          <p className="mx-auto mt-2 max-w-xl text-muted">
            Start free, then upgrade to Individual, Family or School when you&apos;re ready. Full language support comes with every plan, including Free.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/pricing" className="btn-gold">See plans</Link>
            <Link href="/signup" className="btn-primary">Create account</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
