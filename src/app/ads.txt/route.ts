import { SITE_CONFIG } from "@/lib/config/site";

export const revalidate = 3600;

export function GET() {
  const adsenseId = SITE_CONFIG.adsenseId;
  let body: string;

  if (adsenseId) {
    const pubId = adsenseId.startsWith("ca-") ? adsenseId.slice(3) : adsenseId;
    body = `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`;
  } else {
    body =
      "# ads.txt placeholder — configure NEXT_PUBLIC_ADSENSE_ID=ca-pub-XXXXXXXXXXXXXXXX in Vercel to publish automatically.\n";
  }

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
