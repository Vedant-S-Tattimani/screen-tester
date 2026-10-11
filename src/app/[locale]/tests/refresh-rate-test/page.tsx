import { generateSeoMetadata } from "@/lib/seo";
import { Metadata } from "next";
import { TestWrapper } from "@/components/test-runner/TestWrapper";
import { RefreshRatePattern } from "@/components/tests/RefreshRatePattern";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FeatureExplainer } from "@/components/test-runner/FeatureExplainer";
import { getFeatureExplainer, getExplainerLabels } from "@/data/explainers";

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "TestPages.refresh-rate-test" });
  return generateSeoMetadata(
    "/tests/refresh-rate-test",
    t("metaTitle"),
    t("metaDescription"),
    locale,
    [
      "refresh rate test",
      "hz test",
      "screen refresh rate check",
      "144hz test",
      "240hz test",
      "monitor hz test",
      "fps tester",
      "display refresh rate online"
    ]
  );
}

export default async function RefreshRateTest({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "TestPages.refresh-rate-test" });
  const explainerData = getFeatureExplainer("refresh-rate-test", locale);
  const explainerLabels = getExplainerLabels(locale);

  return (
    <TestWrapper testId="refresh-rate-test"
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
      <RefreshRatePattern testId="refresh-rate-test" />
    </TestWrapper>
  );
}

