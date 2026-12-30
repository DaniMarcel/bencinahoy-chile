import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/config/site";
import { getSnapshotCneDataset } from "@/lib/data/cne";
import { getSiiSnapshotSync } from "@/lib/data/sii";
import { ALL_FUELS } from "@/lib/data/types";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const cne = getSnapshotCneDataset();
  const sii = getSiiSnapshotSync();
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [
    { url: siteUrl, lastModified: now, changeFrequency: "hourly", priority: 1.0 },
    { url: `${siteUrl}/comunas`, lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    {
      url: `${siteUrl}/permiso-circulacion`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/calculadora-viaje`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    { url: `${siteUrl}/fuentes`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/acerca`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrl}/contacto`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${siteUrl}/privacidad`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${siteUrl}/terminos`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
  ];

  for (const fuel of ALL_FUELS) {
    entries.push({
      url: `${siteUrl}/combustible/${fuel}`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.88,
    });
  }

  for (const reg of cne.regions) {
    entries.push({
      url: `${siteUrl}/region/${reg.slug}`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.85,
    });
  }

  for (const comuna of cne.comunas) {
    entries.push({
      url: `${siteUrl}/comuna/${comuna.slug}`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.82,
    });
  }

  for (const brand of sii.brands) {
    entries.push({
      url: `${siteUrl}/permiso-circulacion/${brand.slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  // Include top 250 stations (cheapest 93 + largest comunas) in sitemap; all 1,751 remain indexable via internal links
  const stationIds = new Set<number>();
  for (const s of [...cne.stations]
    .filter((x) => Boolean(x.p["93"]))
    .sort((a, b) => (a.p["93"]?.v ?? Infinity) - (b.p["93"]?.v ?? Infinity))
    .slice(0, 125)) {
    stationIds.add(s.id);
  }
  for (const c of cne.comunas.slice(0, 40)) {
    for (const s of cne.stations.filter((x) => x.cs === c.slug).slice(0, 5)) {
      if (stationIds.size >= 250) break;
      stationIds.add(s.id);
    }
  }
  for (const id of stationIds) {
    entries.push({
      url: `${siteUrl}/estacion/${id}`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.65,
    });
  }

  return entries;
}
