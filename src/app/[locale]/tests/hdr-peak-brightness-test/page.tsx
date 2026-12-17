import { generateSeoMetadata } from "@/lib/seo";
import { Metadata } from "next";
import { TestWrapper } from "@/components/test-runner/TestWrapper";
import { HdrPeakBrightnessPattern } from "@/components/tests/HdrPeakBrightnessPattern";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "TestPages.hdr-peak-brightness-test" });
  return generateSeoMetadata("/tests/hdr-peak-brightness-test", t("metaTitle"), t("metaDescription"), locale);
}

export default async function HdrPeakBrightnessTestPage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "TestPages.hdr-peak-brightness-test" });

  return (
    <TestWrapper
      testId="hdr-peak-brightness-test"
      title={t("title")}
      description={<p>{t("description")}</p>}
      instructions={
        <ul className="list-disc pl-5 space-y-1">
          {t.raw("instructions").map((item: string, i: number) => (
            <li key={i} dangerouslySetInnerHTML={{ __html: item }} />
          ))}
        </ul>
      }

    >
      <HdrPeakBrightnessPattern testId="hdr-peak-brightness-test" />
    </TestWrapper>
  );
}
