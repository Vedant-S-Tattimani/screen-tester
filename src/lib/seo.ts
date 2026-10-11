import { routing } from "@/i18n/routing";
import { getLocale } from "next-intl/server";

export const OG_LOCALES: Record<string, string> = {
  en: "en_US",
  hi: "hi_IN",
  es: "es_ES",
  fr: "fr_FR",
  de: "de_DE",
  pt: "pt_BR",
  ja: "ja_JP",
  ko: "ko_KR",
};

/** Default high-value keywords applied when a page doesn't specify its own. */
const DEFAULT_KEYWORDS = [
  "screen tester",
  "monitor test",
  "dead pixel test",
  "display test online",
  "screen test",
  "monitor diagnostic",
  "color accuracy test",
  "refresh rate test",
  "ghosting test",
  "backlight bleed test",
];

export function getBaseUrl(): string {
  // 1. Explicit environment variable configured (e.g. production NEXT_PUBLIC_APP_URL=https://screen-tester.com)
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, '');
  }

  // 2. Fallback production domain (intended Cloudflare deployment domain)
  // Ensures canonical, hreflang, Open Graph, sitemap, and robots URLs always
  // use the valid canonical production domain instead of localhost or old domains.
  return 'https://screen-tester.com';
}

export const BASE_URL = getBaseUrl();

export async function generateSeoMetadata(
  path: string,
  title: string,
  description: string,
  locale?: string,
  keywords?: string[] | string
) {
  let activeLocale = locale;
  if (!activeLocale) {
    try {
      activeLocale = await getLocale();
    } catch {
      activeLocale = "en";
    }
  }

  if (!routing.locales.includes(activeLocale as (typeof routing.locales)[number])) {
    activeLocale = "en";
  }

  const baseUrl = getBaseUrl();
  const cleanPath = path ? path.replace(/^\/+/, '').replace(/\/+$/, '') : '';
  const pathSuffix = cleanPath ? `/${cleanPath}` : '';

  const alternates = routing.locales.reduce((acc, loc) => {
    acc[loc] = `${baseUrl}/${loc}${pathSuffix}`;
    return acc;
  }, {} as Record<string, string>);

  // Add x-default pointing to default locale (en)
  alternates["x-default"] = `${baseUrl}/en${pathSuffix}`;

  const canonicalUrl = `${baseUrl}/${activeLocale}${pathSuffix}`;

  // Sanitize title to prevent duplicate "| Screen Tester | Screen Tester" branding from layout template
  const cleanTitle = title
    ? title.replace(/\s*(\|\s*Screen\s*Tester|-\s*Screen\s*Tester)\s*$/i, '').trim()
    : 'Screen Tester';

  const parsedKeywords = Array.isArray(keywords)
    ? keywords
    : typeof keywords === 'string'
      ? keywords.split(',').map((k) => k.trim()).filter(Boolean)
      : undefined;

  // Use provided keywords or fall back to defaults so every page carries meta keywords
  const finalKeywords = (parsedKeywords && parsedKeywords.length > 0) ? parsedKeywords : DEFAULT_KEYWORDS;

  return {
    metadataBase: new URL(baseUrl),
    title: cleanTitle,
    description,
    keywords: finalKeywords,
    alternates: {
      canonical: canonicalUrl,
      languages: alternates,
    },
    openGraph: {
      title: cleanTitle,
      description,
      url: canonicalUrl,
      siteName: "Screen Tester",
      locale: OG_LOCALES[activeLocale] || activeLocale,
      alternateLocale: routing.locales
        .filter((loc) => loc !== activeLocale)
        .map((loc) => OG_LOCALES[loc] || loc),
      type: "website" as const,
      images: [
        {
          url: "/og-image.jpg",
          width: 1200,
          height: 630,
          alt: `${cleanTitle} – Screen Tester`,
          type: "image/jpeg",
        },
      ],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: cleanTitle,
      description,
      images: ["/og-image.jpg"],
    }
  };
}
