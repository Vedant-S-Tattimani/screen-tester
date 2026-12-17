import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import {getMessages} from "next-intl/server"
import {localTools,copyFor} from "@/lib/studioText"
import { labTools } from "@/data/lab";
import { generateSeoMetadata } from "@/lib/seo";
import {QueueStep} from "@/components/studio/Quick"
import Instrument from "./Instrument";

type Props = { params: Promise<{ locale: string; instrument: string }> };

export function generateStaticParams() {
  return labTools.map(({ id }) => ({ instrument: id }));
}

async function resolveTool({ params }: Props) {
  const { locale, instrument } = await params;
  setRequestLocale(locale);
  const messages=await getMessages({locale});
  const tool = localTools(messages).find((t) => t.id === instrument);
  if (!tool) notFound();
  return { tool, locale,copy:copyFor(messages) };
}

export async function generateMetadata(props: Props) {
  const { tool, locale } = await resolveTool(props);
  return generateSeoMetadata(
    tool.href,
    tool.title,
    tool.description,
    locale,
    [],
  );
}

export default async function Page(props: Props) {
  const { tool,copy } = await resolveTool(props);
  return (
    <div
      data-instrument={tool.id}
      className="mx-auto w-full max-w-3xl px-5 py-20 text-slate-950"
    >
      <Link href="/#all-screen-tests" className="text-blue-700 hover:underline">
        ← {copy("All tests and tools")}
      </Link>
      <h1 className="mt-8 text-4xl font-bold tracking-tight">{tool.title}</h1>
      <p className="tool-guide mb-7 mt-3 text-slate-600">{tool.description}</p>
      <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-8">
        <Instrument key={tool.id} id={tool.id} />
      </section>
      <QueueStep id={tool.id}/>
    </div>
  );
}
