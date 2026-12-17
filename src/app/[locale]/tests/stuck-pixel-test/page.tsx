import { generateSeoMetadata } from "@/lib/seo";
import { Metadata } from "next";
import { TestWrapper } from "@/components/test-runner/TestWrapper";
import { SolidPattern } from "@/components/tests/SolidPattern";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FeatureExplainer } from "@/components/test-runner/FeatureExplainer";
import { getFeatureExplainer, getExplainerLabels } from "@/data/explainers";

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "TestPages.stuck-pixel-test" });
  return generateSeoMetadata("/tests/stuck-pixel-test", t("metaTitle"), t("metaDescription"), locale);
}

const INSPECTION_COLORS = ["#000000", "#FF0000", "#00FF00", "#0000FF", "#FFFFFF"];

export default async function StuckPixelTest({
  params
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "TestPages.stuck-pixel-test" });
  const explainerData = getFeatureExplainer("stuck-pixel-test", locale);
  const explainerLabels = getExplainerLabels(locale);

  return (
    <TestWrapper testId="stuck-pixel-test"
      title={t("title")}
      description={
        <>
          <p dangerouslySetInnerHTML={{ __html: t.raw("description_p1") }} />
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
      <SolidPattern colors={INSPECTION_COLORS} testId="stuck-pixel-test" />
    </TestWrapper>
  );
}

