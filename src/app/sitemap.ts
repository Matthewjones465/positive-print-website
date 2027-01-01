import { hasJournalPosts } from "@/lib/journal";
import type { MetadataRoute } from "next";

const SITE_URL = "https://www.positivepp.co.za";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const showJournal = await hasJournalPosts();
  return [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/catalogue`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/quote/start`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    // Left out while the journal is empty.
    ...(showJournal
      ? [
          {
            url: `${SITE_URL}/journal`,
            lastModified: new Date(),
            changeFrequency: "daily" as const,
            priority: 0.8,
          },
        ]
      : []),
  ];
}
