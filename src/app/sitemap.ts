import { labTools } from "@/data/lab";
import { testPath } from "@/data/testPath";
import { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { monitorTests } from '@/data/tests';
import { monitorGuides } from '@/data/guides';
import { KNOWLEDGE_ARTICLES } from '@/data/knowledgeBase';
import { getBaseUrl } from '@/lib/seo';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getBaseUrl();
  const sitemapEntries: MetadataRoute.Sitemap = [];

  const coreRoutes = [
    { path: '', priority: 1.0, changeFrequency: 'monthly' as const },
    { path: '/tests', priority: 1.0, changeFrequency: 'monthly' as const },
    { path: '/tools', priority: 0.9, changeFrequency: 'monthly' as const },
    { path: '/monitor-inspection', priority: 1.0, changeFrequency: 'monthly' as const },
    { path: '/monitor-inspection/diagnostic', priority: 0.9, changeFrequency: 'monthly' as const },
    { path: '/monitor-inspection/general', priority: 0.9, changeFrequency: 'monthly' as const },
    { path: '/monitor-inspection/new', priority: 0.9, changeFrequency: 'monthly' as const },
    { path: '/monitor-inspection/used', priority: 0.9, changeFrequency: 'monthly' as const },
    { path: '/monitor-inspection/gaming', priority: 0.9, changeFrequency: 'monthly' as const },
    { path: '/monitor-inspection/oled', priority: 0.9, changeFrequency: 'monthly' as const },
    { path: '/monitor-inspection/laptop', priority: 0.9, changeFrequency: 'monthly' as const },
    { path: '/monitor-inspection/tv', priority: 0.9, changeFrequency: 'monthly' as const },
    { path: '/guides', priority: 0.9, changeFrequency: 'monthly' as const },
    { path: '/knowledge-base', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/knowledge-base/troubleshooting', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/tools/browser-compatibility', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/tools/display-bandwidth-calculator', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/tools/viewing-distance-calculator', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/tools/dual-monitor-matcher', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/tools/dpi-calculator', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/tools/dead-pixel-mapper', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/tools/oled-burn-in-calculator', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/tools/display-certificate', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/tools/osd-calibration-guide', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/tools/new-monitor-wizard', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/tools/eink-refresh-tool', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/tools/screen-recorder', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/tools/voice-recorder', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/faq', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/about', priority: 0.5, changeFrequency: 'yearly' as const },
    { path: '/contact', priority: 0.5, changeFrequency: 'yearly' as const },
    { path: '/privacy', priority: 0.3, changeFrequency: 'yearly' as const },
    { path: '/terms', priority: 0.3, changeFrequency: 'yearly' as const },
  ];

  const testRoutes = monitorTests.filter(test => testPath(test.id).startsWith("/tests/")).map(test => ({
    path: testPath(test.id),
    priority: 0.8,
    changeFrequency: 'monthly' as const
  }));

  const guideRoutes = monitorGuides.map(guide => ({
    path: `/guides/${guide.id}`,
    priority: 0.7,
    changeFrequency: 'monthly' as const
  }));

  const knowledgeRoutes = KNOWLEDGE_ARTICLES.map(article => ({
    path: `/knowledge-base/${article.slug}`,
    priority: 0.8,
    changeFrequency: 'monthly' as const
  }));

  const allRoutes = [...coreRoutes, ...labTools.map(tool => ({path: tool.href, priority: 0.8, changeFrequency: "monthly" as const})), ...testRoutes, ...guideRoutes, ...knowledgeRoutes];

  allRoutes.forEach((route) => {
    routing.locales.forEach((locale) => {
      const alternates = routing.locales.reduce((acc, altLocale) => {
        acc[altLocale] = `${baseUrl}/${altLocale}${route.path}`;
        return acc;
      }, {} as Record<string, string>);

      // Add x-default
      alternates['x-default'] = `${baseUrl}/en${route.path}`;

      sitemapEntries.push({
        url: `${baseUrl}/${locale}${route.path}`,
        lastModified: new Date(),
        changeFrequency: route.changeFrequency,
        priority: route.priority,
        alternates: {
          languages: alternates,
        },
      });
    });
  });

  return sitemapEntries;
}
