import { getSiteUrl, SITE_CONFIG } from "@/lib/config/site";
import { FUEL_META, type FuelKey, type Station } from "@/lib/data/types";

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface FaqEntry {
  question: string;
  answer: string;
}

export function buildWebSiteJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_CONFIG.name,
    url: siteUrl,
    inLanguage: "es-CL",
    description: SITE_CONFIG.description,
    publisher: {
      "@type": "Organization",
      name: SITE_CONFIG.name,
      url: siteUrl,
      parentOrganization: {
        "@type": "Organization",
        name: SITE_CONFIG.hubName,
        url: SITE_CONFIG.hubUrl,
      },
    },
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/comunas?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.path === "/" ? siteUrl : `${siteUrl}${item.path}`,
    })),
  };
}

export function buildFaqJsonLd(faqs: FaqEntry[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildDatasetJsonLd(params: {
  name: string;
  description: string;
  path: string;
  dateModified: string;
  creatorName: string;
  creatorUrl: string;
  variableMeasured?: string[];
}) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: params.name,
    description: params.description,
    url: `${siteUrl}${params.path}`,
    inLanguage: "es-CL",
    dateModified: params.dateModified,
    isAccessibleForFree: true,
    creator: {
      "@type": "Organization",
      name: params.creatorName,
      url: params.creatorUrl,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_CONFIG.name,
      url: siteUrl,
    },
    spatialCoverage: {
      "@type": "Place",
      name: "Chile",
    },
    ...(params.variableMeasured ? { variableMeasured: params.variableMeasured } : {}),
  };
}

export function buildStationItemListJsonLd(params: {
  name: string;
  path: string;
  stations: Station[];
  fuel: FuelKey;
}) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: params.name,
    url: `${siteUrl}${params.path}`,
    numberOfItems: params.stations.length,
    itemListElement: params.stations.slice(0, 20).map((st, idx) => {
      const fp = st.p[params.fuel];
      return {
        "@type": "ListItem",
        position: idx + 1,
        url: `${siteUrl}/estacion/${st.id}`,
        item: {
          "@type": "GasStation",
          name: `${st.m} — ${st.d}`,
          address: {
            "@type": "PostalAddress",
            streetAddress: st.d,
            addressLocality: st.c,
            addressRegion: st.r,
            addressCountry: "CL",
          },
          ...(fp
            ? {
                makesOffer: {
                  "@type": "Offer",
                  name: FUEL_META[params.fuel].name,
                  price: fp.v,
                  priceCurrency: "CLP",
                },
              }
            : {}),
        },
      };
    }),
  };
}

export function buildGasStationJsonLd(station: Station) {
  const siteUrl = getSiteUrl();
  const offers = (Object.entries(station.p) as [FuelKey, { v: number; t: string; as: boolean }][])
    .filter(([, price]) => Boolean(price))
    .map(([fuelKey, price]) => ({
      "@type": "Offer",
      name: FUEL_META[fuelKey].name,
      price: price.v,
      priceCurrency: "CLP",
      priceValidUntil: price.t,
      availability: "https://schema.org/InStock",
      url: `${siteUrl}/estacion/${station.id}`,
    }));

  return {
    "@context": "https://schema.org",
    "@type": "GasStation",
    name: `${station.m} ${station.d}, ${station.c}`,
    url: `${siteUrl}/estacion/${station.id}`,
    brand: {
      "@type": "Brand",
      name: station.m,
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: station.d,
      addressLocality: station.c,
      addressRegion: station.r,
      addressCountry: "CL",
    },
    ...(station.lat != null && station.lng != null
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: station.lat,
            longitude: station.lng,
          },
        }
      : {}),
    makesOffer: offers,
  };
}

export function buildSoftwareAppJsonLd(params: {
  name: string;
  description: string;
  path: string;
  applicationCategory?: string;
}) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: params.name,
    description: params.description,
    url: `${siteUrl}${params.path}`,
    applicationCategory: params.applicationCategory || "UtilitiesApplication",
    operatingSystem: "Web",
    inLanguage: "es-CL",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "CLP",
    },
  };
}
