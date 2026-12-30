export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");

  const prodVercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (prodVercel) return `https://${prodVercel.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;

  const previewVercel = process.env.VERCEL_URL?.trim();
  if (previewVercel) return `https://${previewVercel.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;

  return "https://bencinahoy-chile.vercel.app";
}

export const SITE_CONFIG = {
  name: "BencinaHoy Chile",
  shortName: "BencinaHoy",
  tagline: "Bencina, Diésel y Parafina más barata por comuna en vivo + Permiso de Circulación SII",
  description:
    "Compara el precio de la bencina 93, 95, 97, diésel y parafina hoy en más de 310 comunas de Chile con datos oficiales de la CNE, más tasación fiscal y permiso de circulación del SII.",
  locale: "es_CL",
  language: "es-CL",
  country: "CL",
  hubName: "OpenDataChile",
  hubUrl: (process.env.NEXT_PUBLIC_HUB_URL?.trim() || "https://opendatachile.vercel.app").replace(/\/+$/, ""),
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "contacto@opendatachile.cl",
  adsenseId: process.env.NEXT_PUBLIC_ADSENSE_ID?.trim() || "",
  gaId: process.env.NEXT_PUBLIC_GA_ID?.trim() || "",
  repoUrl: "https://github.com/DaniMarcel/bencinahoy-chile",
} as const;
