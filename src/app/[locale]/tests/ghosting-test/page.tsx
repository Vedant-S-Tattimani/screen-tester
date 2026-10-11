import { generateSeoMetadata } from "@/lib/seo";
import { Metadata } from "next";
import { TestWrapper } from "@/components/test-runner/TestWrapper";
import { MotionPattern } from "@/components/tests/MotionPattern";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FeatureExplainer } from "@/components/test-runner/FeatureExplainer";
import { getFeatureExplainer, getExplainerLabels } from "@/data/explainers";

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "TestPages.ghosting-test" });
  return generateSeoMetadata(
    "/tests/ghosting-test",
    t("metaTitle"),
    t("metaDescription"),
    locale,
    [
      "ghosting test",
      "monitor ghosting test",
      "ufo ghosting test",
      "motion blur test",
      "response time test",
      "pixel response test",
      "screen ghosting check",
      "display blur test"
    ]
  );
}

export default async function GhostingTest({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "TestPages.ghosting-test" });
  const explainerData = getFeatureExplainer("ghosting-test", locale);
  const explainerLabels = getExplainerLabels(locale);

  return (
    <TestWrapper testId="ghosting-test"
      title={t("title")}
      description={
        <>
          <p>{t("description_p1")}</p>
        </>
      }
      instructions={
        <ul className="list-disc pl-5 space-y-1">
          {t.raw("instructions").map((item: string, i: number) => (
            <li key={i} dangerouslySetInnerHTML={{ __html: item }} />
          ))}
        </ul>
      }
      educationalContent={
        explainerData ? (
          <FeatureExplainer data={explainerData} labels={explainerLabels} />
        ) : undefined
      }
    >
      <MotionPattern testId="ghosting-test" />
    </TestWrapper>
  );
}

