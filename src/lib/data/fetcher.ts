import dns from "node:dns";
import type { DataEnvelope } from "./types";

// Ensure IPv4-first DNS resolution on Linux/Node 22 so Chilean government APIs (CNE) never stall on IPv6.
try {
  dns.setDefaultResultOrder("ipv4first");
} catch {
  // Ignore in runtimes that disallow changing DNS order
}

export interface FetchWithFallbackOptions<TRaw, TParsed> {
  url: string;
  sourceName: string;
  sourceUrl: string;
  ttlSeconds: number;
  timeoutMs?: number;
  retries?: number;
  /** Set true for >2MB JSON payloads so Next.js does not warn about the 2MB fetch Data Cache cap */
  skipDataCache?: boolean;
  parseAndValidate: (raw: TRaw) => TParsed | null;
  fallback: () => { data: TParsed; fetchedAt: string };
}

async function fetchJsonOnce<TRaw>(
  url: string,
  ttlSeconds: number,
  timeoutMs: number,
  skipDataCache: boolean
): Promise<TRaw> {
  const init: RequestInit & { next?: { revalidate: number } } = {
    headers: {
      Accept: "application/json",
      "User-Agent": "BencinaHoyChile/1.0 (+https://bencinahoy-chile.vercel.app)",
    },
    signal: AbortSignal.timeout(timeoutMs),
  };

  if (!skipDataCache) {
    init.next = { revalidate: ttlSeconds };
  }

  const res = await fetch(url, init);

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${url}`);
  }

  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("text/html")) {
    throw new Error(`Received HTML maintenance page from ${url}`);
  }

  return (await res.json()) as TRaw;
}

/**
 * 3-tier resilient fetcher:
 * 1. Live API with Next.js ISR revalidation, 6s timeout, 1 fast retry, and strict schema validation.
 * 2. Next.js stale-while-revalidate ISR cache on runtime revalidation.
 * 3. Bundled verified static snapshot fallback so builds and cold starts NEVER fail.
 */
export async function fetchWithFallback<TRaw, TParsed>(
  options: FetchWithFallbackOptions<TRaw, TParsed>
): Promise<DataEnvelope<TParsed>> {
  const {
    url,
    sourceName,
    sourceUrl,
    ttlSeconds,
    timeoutMs = 6000,
    retries = 1,
    skipDataCache = false,
    parseAndValidate,
    fallback,
  } = options;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const raw = await fetchJsonOnce<TRaw>(url, ttlSeconds, timeoutMs, skipDataCache);
      const parsed = parseAndValidate(raw);
      if (parsed !== null) {
        return {
          data: parsed,
          meta: {
            sourceName,
            sourceUrl,
            fetchedAt: new Date().toISOString(),
            isFallback: false,
            ttlSeconds,
          },
        };
      }
      throw new Error(`Schema validation failed for ${url}`);
    } catch {
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 400));
      }
    }
  }

  const snap = fallback();
  return {
    data: snap.data,
    meta: {
      sourceName,
      sourceUrl,
      fetchedAt: snap.fetchedAt,
      isFallback: true,
      ttlSeconds,
    },
  };
}
