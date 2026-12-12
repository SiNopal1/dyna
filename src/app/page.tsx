import Link from "next/link";
import { BookCheck, FileCode2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, Badge } from "@/components/ui/Card";
import { KnowledgeSculptureCanvas } from "@/components/three/KnowledgeSculptureCanvas";

const CAPABILITIES = [
  {
    num: "01",
    title: "AI Skill + Validated JSON Import",
    body: "Download our standalone Markdown AI Skill, generate Schema v1.0.0 JSON in ChatGPT, Claude, or Gemini, and preview every question and explanation before saving. Zero API keys required.",
    meta: "Schema v1.0.0 · Local preview",
    href: "/ai-skill",
    linkLabel: "Read the AI Skill guide",
  },
  {
    num: "02",
    title: "Free Stackable Superpowers",
    body: "Activate Streak Boost, Double Points, and 15s Score Boost simultaneously. Each power runs on an independent question cooldown so timing stays strategic.",
    meta: "Streak Boost · 2x Points · 15s Rush",
    href: null,
    linkLabel: null,
  },
  {
    num: "03",
    title: "Synchronized 2-Player PvP",
    body: "Create a room and share a 6-character code to duel a classmate on the exact same questions in real time with server-authoritative scoring.",
    meta: "Live presence · Shared round timer",
    href: "/pvp",
    linkLabel: "Open PvP Arena",
  },
  {
    num: "04",
    title: "Flexible Sharing & Privacy Controls",
    body: "Organize your own question banks and set visibility to Public, Unlisted (direct link), or Private.",
    meta: "Public · Unlisted · Private",
    href: "/dashboard",
    linkLabel: "Manage question banks",
  },
];

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: featuredBanks } = await supabase
    .from("question_banks")
    .select("id, title, description, share_code, question_count, author_label")
    .eq("visibility", "PUBLIC")
    .gt("question_count", 0)
    .order("updated_at", { ascending: false })
    .limit(3);

  return (
    <div>
      {/* Hero Section: Neon Display headline + Borderless 3D Floating Academic Books & Cards */}
      <section className="border-b border-line bg-canvas">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <h1 className="font-display text-4xl font-normal tracking-[-0.04em] text-ink sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
                Turn lecture notes into deliberate practice that{" "}
                <span className="text-[#cae6dc] light:text-[#285d49]">actually sticks</span>.
              </h1>

              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-ink-secondary sm:text-lg">
                Dyna pairs explanation-first quizzes with stackable superpowers, XP progression, and
                real-time 2-player PvP. Play public sets immediately as a guest, or sign in to build
                custom question banks and import AI-generated JSON packs.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/explore"
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-brand px-6 text-sm font-semibold text-brand-ink transition-colors duration-150 hover:bg-brand-hover"
                >
                  Play a public quiz
                </Link>
                <Link
                  href={user ? "/dashboard" : "/register"}
                  className="inline-flex min-h-12 items-center justify-center rounded border border-line-strong bg-surface px-5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-subtle"
                >
                  {user ? "Open dashboard" : "Create free account"}
                </Link>
                <Link
                  href="/ai-skill"
                  className="inline-flex min-h-12 items-center gap-1.5 rounded px-3 text-sm font-medium text-[#cae6dc] light:text-[#285d49] transition-colors duration-150 hover:bg-subtle"
                >
                  <FileCode2 className="h-4 w-4" aria-hidden="true" />
                  Download AI Skill
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <KnowledgeSculptureCanvas />
            </div>
          </div>
        </div>
      </section>

      {/* Bold Full-Bleed Editorial Study Hall Atmosphere Band */}
      <section className="relative w-full overflow-hidden border-b border-line bg-[#14171a]">
        <img
          src="/images/landing-study-atmosphere.jpg"
          alt="Sunlit university library reading hall with oak tables, hardcover textbooks, and arched windows"
          width={1344}
          height={756}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#000000]/92 via-[#000000]/72 to-[#000000]/35"
        />

        <div className="relative mx-auto flex min-h-[340px] max-w-6xl flex-col justify-end px-4 py-14 sm:min-h-[420px] sm:px-6 sm:py-16">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold text-[#cae6dc]">
              Active Recall · Immediate Explanations
            </p>
            <h2 className="mt-2.5 font-display text-3xl font-semibold leading-tight text-white sm:text-4xl">
              Read the explanation, close the gap, and remember it on exam day.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#b6bac2] sm:text-base">
              Passive rereading fades fast. Dyna turns your own course PDFs and lecture slides into
              timed recall sessions where every missed concept is flagged for review.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/explore"
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#cae6dc] px-5 text-sm font-semibold text-[#111111] transition-colors duration-150 hover:bg-[#b4dbd0]"
              >
                Start a public session
              </Link>
              <Link
                href="/pvp"
                className="inline-flex min-h-11 items-center justify-center rounded border border-[#303236] bg-[#111315]/85 px-5 text-sm font-semibold text-white transition-colors duration-150 hover:border-[#cae6dc]/50 hover:bg-[#18191b]"
              >
                Challenge a classmate in PvP
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Numbered Index + Bold Vertical Still-Life Frame */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Built around how university students actually revise.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                Every mechanic serves retention: immediate explanations after every answer, fast
                JSON authoring from your own notes, and optional head-to-head study duels.
              </p>
            </div>

            <figure className="relative overflow-hidden rounded border border-line-strong bg-[#111315]">
              <img
                src="/images/feature-notes-to-quiz.jpg"
                alt="Open cream notebook with study diagrams, brass fountain pen, navy hardcover book, and laptop on an oak desk"
                width={1152}
                height={864}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent px-4 pb-3.5 pt-10 text-xs font-medium text-[#cae6dc]">
                From lecture notes to validated Schema v1.0.0 question packs in minutes.
              </figcaption>
            </figure>
          </div>

          <div className="lg:col-span-7 divide-y divide-line border-t border-b border-line">
            {CAPABILITIES.map((item) => (
              <div key={item.num} className="grid gap-3 py-6 sm:grid-cols-12 sm:items-start">
                <span className="font-mono text-sm font-semibold text-[#cae6dc] light:text-[#285d49] sm:col-span-2">
                  {item.num}
                </span>
                <div className="sm:col-span-10">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-ink">{item.title}</h3>
                    <span className="font-mono text-xs text-ink-muted">{item.meta}</span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{item.body}</p>
                  {item.href && item.linkLabel && (
                    <Link
                      href={item.href}
                      className="mt-3 inline-flex items-center text-sm font-medium text-[#cae6dc] light:text-[#285d49] underline-offset-4 hover:underline"
                    >
                      {item.linkLabel}
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Playable Public Question Banks (Real DB content) */}
      {featuredBanks && featuredBanks.length > 0 && (
        <section className="border-t border-line bg-surface/60">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                  Ready to play now
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Public question banks you can start immediately without signing in.
                </p>
              </div>
              <Link
                href="/explore"
                className="text-sm font-semibold text-brand underline-offset-4 hover:underline dark:text-[#93bce8]"
              >
                Browse all public banks
              </Link>
            </div>

            <div className="mt-7 grid gap-4 md:grid-cols-3">
              {featuredBanks.map((bank) => (
                <Card key={bank.id} interactive className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="blue">{bank.question_count} questions</Badge>
                      <span className="text-xs font-medium text-ink-muted">
                        {bank.author_label || "Dyna"}
                      </span>
                    </div>
                    <h3 className="mt-3.5 font-display text-lg font-bold text-ink">{bank.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary line-clamp-2">
                      {bank.description || "Academic practice set."}
                    </p>
                  </div>
                  <div className="mt-6 flex items-center gap-2 border-t border-line pt-4">
                    <Link
                      href={`/play/${bank.id}`}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-brand px-4 text-sm font-semibold text-brand-ink transition-colors duration-150 hover:bg-brand-hover"
                    >
                      <BookCheck className="h-4 w-4" aria-hidden="true" />
                      Start quiz
                    </Link>
                    <Link
                      href={`/b/${bank.share_code}`}
                      className="inline-flex min-h-11 items-center justify-center rounded border border-line-strong bg-surface px-3.5 text-sm font-medium text-ink-secondary transition-colors duration-150 hover:bg-subtle hover:text-ink"
                    >
                      Details
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
