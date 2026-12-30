import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { PermisoExplorer } from "@/components/PermisoExplorer";
import { SourceBadge } from "@/components/SourceBadge";
import {
  getSiiBrandBySlug,
  getSiiDataset,
  getSiiSnapshotSync,
  getSiiVehiclesByBrand,
} from "@/lib/data/sii";
import { buildDatasetJsonLd, buildFaqJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatCLP, formatNumber } from "@/lib/utils/format";
import styles from "@/styles/pages.module.css";

export const revalidate = 86400;

export function generateStaticParams() {
  const sii = getSiiSnapshotSync();
  return sii.brands.map((b) => ({ marca: b.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ marca: string }>;
}): Promise<Metadata> {
  const { marca } = await params;
  const brand = getSiiBrandBySlug(marca);
  if (!brand) {
    return buildMetadata({
      title: "Marca no encontrada",
      description: "Marca no encontrada en el índice SII.",
      path: `/permiso-circulacion/${marca}`,
      noIndex: true,
    });
  }

  return buildMetadata({
    title: `Permiso de Circulación ${brand.marca} — Tasación Fiscal SII 2026–2027`,
    description: `Consulta la tasación fiscal y permiso de circulación SII para vehículos ${brand.marca} en Chile (${formatNumber(brand.totalRegistros)} versiones, permiso mediano ${formatCLP(brand.medianPermiso)}, desde ${formatCLP(brand.minPermiso)}).`,
    path: `/permiso-circulacion/${brand.slug}`,
    keywords: [
      `permiso de circulacion ${brand.marca.toLowerCase()}`,
      `tasacion fiscal ${brand.marca.toLowerCase()} sii`,
      `valor permiso ${brand.marca.toLowerCase()} 2026`,
    ],
  });
}

export default async function PermisoMarcaPage({
  params,
}: {
  params: Promise<{ marca: string }>;
}) {
  const { marca } = await params;
  const { data: sii, meta } = await getSiiDataset();
  const brand = sii.brands.find((b) => b.slug === marca);
  if (!brand) notFound();

  const brandVehicles = getSiiVehiclesByBrand(brand.slug);
  const otherBrands = sii.brands.filter((b) => b.slug !== brand.slug).slice(0, 16);

  const faqs = [
    {
      question: `¿Cuánto cuesta el Permiso de Circulación de un ${brand.marca} en Chile?`,
      answer: `Según la tabla oficial del SII (${formatNumber(brand.totalRegistros)} registros de ${brand.marca} entre ${brand.minYear} y ${brand.maxYear}), el Permiso de Circulación mediano de un ${brand.marca} es de ${formatCLP(brand.medianPermiso)}, con valores que van desde ${formatCLP(brand.minPermiso)} hasta ${formatCLP(brand.maxPermiso)} según modelo, versión y año.`,
    },
    {
      question: `¿Cuál es la tasación fiscal mediana de los autos ${brand.marca} en el SII?`,
      answer: `La tasación fiscal mediana de los modelos ${brand.marca} en la nómina liv2026.xlsx es de ${formatCLP(brand.medianTasacion)} (rango entre ${formatCLP(brand.minTasacion)} y ${formatCLP(brand.maxTasacion)}).`,
    },
    {
      question: `¿Puedo pagar el Permiso de Circulación de mi ${brand.marca} en 2 cuotas?`,
      answer: `Sí. La primera cuota del 50% (mediana referencial de ${formatCLP(Math.round(brand.medianPermiso / 2))} para ${brand.marca}) se paga hasta el 31 de marzo y la segunda cuota del 50% hasta el 31 de agosto en la misma municipalidad.`,
    },
  ];

  return (
    <>
      <JsonLd
        data={[
          buildDatasetJsonLd({
            name: `Tasación Fiscal y Permiso de Circulación ${brand.marca} (SII Chile)`,
            description: `Valores oficiales SII de tasación fiscal y permiso de circulación para ${brand.totalModelos} modelos de ${brand.marca} en Chile.`,
            path: `/permiso-circulacion/${brand.slug}`,
            dateModified: meta.fetchedAt,
            creatorName: "Servicio de Impuestos Internos (SII)",
            creatorUrl: "https://www.sii.cl",
          }),
          buildFaqJsonLd(faqs),
        ]}
      />

      <section className={styles.pageHeader}>
        <div className="container">
          <Breadcrumbs
            items={[
              { name: "Inicio", path: "/" },
              { name: "Permiso de Circulación SII", path: "/permiso-circulacion" },
              { name: brand.marca, path: `/permiso-circulacion/${brand.slug}` },
            ]}
          />
          <span className={styles.kicker}>
            SII TASACIÓN FISCAL · {formatNumber(brand.totalRegistros)} VERSIONES ·{" "}
            {brand.totalModelos} MODELOS
          </span>
          <h1>Permiso de Circulación {brand.marca} — Tasación Fiscal SII</h1>

          <div className="answer-capsule">
            En la nómina oficial del SII (<code>liv2026.xlsx</code>), los vehículos{" "}
            <strong>{brand.marca}</strong> registran una{" "}
            <strong>tasación fiscal mediana de {formatCLP(brand.medianTasacion)}</strong> y un{" "}
            <strong>permiso de circulación mediano de {formatCLP(brand.medianPermiso)}</strong>{" "}
            (desde <strong className="mono">{formatCLP(brand.minPermiso)}</strong> hasta{" "}
            <strong className="mono">{formatCLP(brand.maxPermiso)}</strong> a través de{" "}
            {formatNumber(brand.totalRegistros)} versiones oficiales entre {brand.minYear} y{" "}
            {brand.maxYear}).
          </div>

          <div className={styles.statStrip}>
            <div className={`${styles.statCard} ${styles.statCardAccent}`}>
              <span className={styles.statLabel}>Permiso Mediano</span>
              <span className={`${styles.statValue} ${styles.statValueEmerald}`}>
                {formatCLP(brand.medianPermiso)}
              </span>
              <span className={styles.statSub}>
                2 cuotas aprox. {formatCLP(Math.round(brand.medianPermiso / 2))}
              </span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Permiso Mínimo</span>
              <span className={styles.statValue}>{formatCLP(brand.minPermiso)}</span>
              <span className={styles.statSub}>Máximo: {formatCLP(brand.maxPermiso)}</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Tasación Mediana SII</span>
              <span className={styles.statValue}>{formatCLP(brand.medianTasacion)}</span>
              <span className={styles.statSub}>Años {brand.minYear}–{brand.maxYear}</span>
            </div>
            <div className={`${styles.statCard} ${styles.statCardCobalt}`}>
              <span className={styles.statLabel}>Modelos {brand.marca}</span>
              <span className={styles.statValue}>{formatNumber(brand.totalModelos)}</span>
              <span className={styles.statSub}>{formatNumber(brand.totalRegistros)} registros SII</span>
            </div>
          </div>

          <div className={styles.badgeWrap}>
            <SourceBadge
              sourceName={meta.sourceName}
              sourceUrl={meta.sourceUrl}
              fetchedAt={meta.fetchedAt}
              extraNote={`Marca ${brand.marca}`}
            />
          </div>
        </div>
      </section>

      <div className="container">
        <AdSlot variant="below-answer" />

        <section className="section">
          <PermisoExplorer
            brands={sii.brands}
            vehicles={brandVehicles}
            lockedBrandSlug={brand.slug}
          />
        </section>

        <AdSlot variant="in-content" />

        <section className="section">
          <div className="section-header">
            <h2>Preguntas frecuentes: Permiso de Circulación {brand.marca}</h2>
          </div>
          <div className="faq-list">
            {faqs.map((faq) => (
              <details key={faq.question} className="faq-item">
                <summary>{faq.question}</summary>
                <div className="faq-answer">{faq.answer}</div>
              </details>
            ))}
          </div>
        </section>

        <section className="section">
          <div className="section-header">
            <h2>Otras marcas populares en el SII</h2>
            <Link href="/permiso-circulacion" className="btn btn-outline">
              Ver las 40 marcas →
            </Link>
          </div>
          <div className="link-grid">
            {otherBrands.map((ob) => (
              <Link key={ob.slug} href={`/permiso-circulacion/${ob.slug}`} className="link-tile">
                <span>{ob.marca}</span>
                <span className="link-tile-meta">{formatCLP(ob.medianPermiso)}</span>
              </Link>
            ))}
          </div>
        </section>

        <AdSlot variant="pre-footer" />
      </div>
    </>
  );
}
