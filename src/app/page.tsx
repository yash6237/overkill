import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { WorkloadTool } from "@/components/tool/WorkloadTool";
import { MODELS, PRICES_CHECKED_ON, PROVIDER_IDS } from "@/lib/catalog";

const FAQ: { question: string; answer: React.ReactNode }[] = [
  {
    question: "How accurate is this?",
    answer: (
      <>
        Costs are exact for the numbers you enter: official per-token prices, multiplied out. The
        savings are estimates. They assume a new model writes about as many tokens as your current
        one, and that public benchmarks say something about your task. Test before you switch.{" "}
        <Link href="/methodology" className="link">
          See the full method
        </Link>
        .
      </>
    ),
  },
  {
    question: "Is my data stored?",
    answer:
      "Your report is: the models, volumes and savings, at a link only you have until you share it. Your description is sent to Claude to fill in the form and is not stored by us. The names you give workloads stay in your browser. We store your email only if you type it in.",
  },
  {
    question: "Does an AI work out the savings?",
    answer:
      "No. AI only reads your description and fills in the form, and you check it. Every cost and recommendation is ordinary code with the same answer every time.",
  },
  {
    question: "Why does it say to keep my model?",
    answer:
      "Because switching costs you testing time. We only suggest it when a model that meets your quality bar saves at least 10%. If your setup is already efficient, we say so.",
  },
  {
    question: "What does Meterline get out of this?",
    answer:
      "If your savings are over $1,000 a month, we offer you a call about Meterline's discounted capacity. It is always shown separately and never changes which model we recommend.",
  },
];

export default function Home() {
  return (
    <>
      <SiteHeader>
        <Link href="/methodology" className="link">
          How it works
        </Link>
      </SiteHeader>
      <main id="main">
        <WorkloadTool>
          <div>
            <p className="eyebrow flex items-center gap-2 text-accent-bright">
              <span className="size-1.5 rounded-full bg-accent-bright glow shadow-[0_0_12px_#34d399]" />
              Free LLM cost check
            </p>
            <h1 className="wide mt-5 text-[2.6rem] leading-[0.98] sm:text-6xl">
              Stop paying frontier prices for <span className="money">easy requests</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-white/80 sm:text-xl">
              Describe how you use LLM APIs. Get a free breakdown of what to switch, cache or batch,
              and what each change saves.
            </p>
            <dl className="mt-9 grid max-w-xl grid-cols-3 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10">
              {[
                [String(MODELS.filter((model) => !model.legacy).length), "current models priced"],
                [String(PROVIDER_IDS.length), "providers compared"],
                ["0", "sign-ups needed"],
              ].map(([value, label]) => (
                <div key={label} className="flex flex-col-reverse bg-night/80 px-4 py-3">
                  <dt className="text-xs text-haze">{label}</dt>
                  <dd className="wide text-2xl tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-sm text-haze">
              Official list prices, checked{" "}
              <time dateTime={PRICES_CHECKED_ON}>{PRICES_CHECKED_ON}</time>, with every source on
              the method page.
            </p>
          </div>
        </WorkloadTool>

        <section className="px-5 pb-16 sm:px-8 sm:pb-24">
          <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-6 border-t border-line pt-12 lg:grid-cols-[1fr_2fr]">
            <h2 className="wide text-2xl sm:text-3xl">Fair questions</h2>
            <dl className="grid gap-7">
              {FAQ.map(({ question, answer }) => (
                <div key={question}>
                  <dt className="text-lg font-bold">{question}</dt>
                  <dd className="mt-1.5 max-w-2xl">{answer}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>
    </>
  );
}
