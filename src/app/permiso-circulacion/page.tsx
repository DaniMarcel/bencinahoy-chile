import Link from "next/link";
import { AdSlot } from "@/components/AdSlot";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { PermisoExplorer } from "@/components/PermisoExplorer";
import { SourceBadge } from "@/components/SourceBadge";
import { getSiiDataset, UTM_PROYECTADA_2027, UTM_REFERENCIA_2026 } from "@/lib/data/sii";
import { buildDatasetJsonLd, buildFaqJsonLd, buildSoftwareAppJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatCLP, formatNumber } from "@/lib/utils/format";
import styles from "@/styles/pages.module.css";

export const revalidate = 86400;

export const metadata = buildMetadata({
  title: "Permiso de Circulación y Tasación Fiscal SII Chile — Buscador y Calculadora 2026–2027",
  description:
    "Consulta la tasación fiscal y el valor del Permiso de Circulación SII por marca, modelo y año (40 marcas principales de Chile), calcula tramos en UTM (D.L. 3.063) y revisa la guía SOAP 2027.",
  path: "/permiso-circulacion",
  keywords: [
    "permiso de circulacion sii",
    "tasacion fiscal vehiculos sii 2026",
    "permiso de circulacion 2027 chile",
    "calcular permiso de circulacion utm",
    "soap 2027 chile",
  ],
});

export default async function PermisoCirculacionPage() {
  const { data: sii, meta } = await getSiiDataset();

  const faqs = [
    {
      question: "¿Cómo se calcula el Permiso de Circulación en Chile según el SII?",
      answer: `El valor se determina aplicando los tramos progresivos del Decreto Ley N° 3.063 sobre la Tasación Fiscal oficial publicada por el SII cada año: 1% hasta 60 UTM, 2% entre 60 y 120 UTM, 3% entre 120 y 250 UTM, 4% entre 250 y 400 UTM y 4,5% sobre 400 UTM, con un piso mínimo legal de 0,5 UTM (${formatCLP(Math.round(UTM_REFERENCIA_2026 * 0.5))} con UTM 2026).`,
    },
    {
      question: "¿Cuándo se publica la tasación fiscal SII 2027 y cuál es el plazo de pago?",
      answer:
        "El Servicio de Impuestos Internos publica tradicionalmente la nómina oficial de tasación fiscal del año tributario durante las últimas semanas de enero (archivo liv2027.xlsx). El plazo legal para pagar el Permiso de Circulación de vehículos particulares (o su primera cuota del 50%) vence el 31 de marzo de cada año; la segunda cuota se paga hasta el 31 de agosto reajustada por IPC.",
    },
    {
      question: "¿Qué documentos se necesitan para pagar el Permiso de Circulación y el SOAP 2027?",
      answer:
        "Necesitas cuatro requisitos al día: (1) Permiso de Circulación del año anterior pagado, (2) Seguro Obligatorio de Accidentes Personales (SOAP) vigente hasta el 31 de marzo del año siguiente, (3) Revisión Técnica y de Gases vigente (u homologación para autos nuevos), y (4) no registrar multas de tránsito impagas ni estar en el Registro de Pasajeros Infractores.",
    },
    {
      question: "¿Los vehículos eléctricos tienen rebaja en el Permiso de Circulación?",
      answer:
        "Sí. De acuerdo con la Ley 21.505 de Almacenamiento y Electromovilidad, los vehículos 100% eléctricos e híbridos enchufables cero emisiones cuentan con rebaja gradual del impuesto del permiso de circulación durante sus primeros años de vigencia legal.",
    },
  ];

  return (
    <>
      <JsonLd
        data={[
          buildDatasetJsonLd({
            name: "Tasación Fiscal y Permiso de Circulación de Vehículos Livianos SII Chile 2026",
            description: `Nómina oficial SII (${sii.resolucion}) con ${formatNumber(sii.stats.totalRegistrosSii)} registros totales y buscador interactivo de ${sii.stats.topBrandsIncluded} marcas principales.`,
            path: "/permiso-circulacion",
            dateModified: meta.fetchedAt,
            creatorName: "Servicio de Impuestos Internos (SII)",
            creatorUrl: "https://www.sii.cl",
            variableMeasured: ["Tasación Fiscal CLP", "Permiso de Circulación CLP", "Código SII"],
          }),
          buildSoftwareAppJsonLd({
            name: "Calculadora de Permiso de Circulación SII Chile",
            description:
              "Herramienta gratuita para consultar tasación fiscal SII por marca, modelo y año y calcular el impuesto progresivo por tramos en UTM.",
            path: "/permiso-circulacion",
            applicationCategory: "FinanceApplication",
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
            ]}
          />
          <span className={styles.kicker}>
            SII OFICIAL · {formatNumber(sii.stats.totalRegistrosSii)} VEHÍCULOS ANALIZADOS ·{" "}
            {sii.stats.topBrandsIncluded} MARCAS PRINCIPALES
          </span>
          <h1>Tasación Fiscal y Permiso de Circulación SII Chile</h1>

          <div className="answer-capsule">
            Consulta el valor oficial de <strong>tasación fiscal y permiso de circulación</strong>{" "}
            según la nómina oficial del Servicio de Impuestos Internos (
            <strong>{formatNumber(sii.stats.totalRegistrosSii)} registros</strong> en{" "}
            <code>liv2026.xlsx</code>). Con la UTM de referencia 2026 (
            <strong className="mono">{formatCLP(UTM_REFERENCIA_2026)}</strong>) el mínimo legal es{" "}
            <strong className="mono">{formatCLP(Math.round(UTM_REFERENCIA_2026 * 0.5))}</strong>{" "}
            (0,5 UTM), y puedes simular también la proyección 2027 con UTM de{" "}
            <strong className="mono">{formatCLP(UTM_PROYECTADA_2027)}</strong>.
          </div>

          <div className={styles.statStrip}>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Registros SII liv2026</span>
              <span className={styles.statValue}>{formatNumber(sii.stats.totalRegistrosSii)}</span>
              <span className={styles.statSub}>{sii.stats.totalMarcasSii} marcas en planilla oficial</span>
            </div>
            <div className={`${styles.statCard} ${styles.statCardCobalt}`}>
              <span className={styles.statLabel}>Índice Rápido</span>
              <span className={styles.statValue}>{formatNumber(sii.stats.indexedVehicles)}</span>
              <span className={styles.statSub}>
                Top {sii.stats.topBrandsIncluded} marcas · años {sii.stats.yearRange}
              </span>
            </div>
            <div className={`${styles.statCard} ${styles.statCardAccent}`}>
              <span className={styles.statLabel}>Mínimo Legal (0,5 UTM)</span>
              <span className={`${styles.statValue} ${styles.statValueEmerald}`}>
                {formatCLP(Math.round(UTM_REFERENCIA_2026 * 0.5))}
              </span>
              <span className={styles.statSub}>Base UTM 2026 ({formatCLP(UTM_REFERENCIA_2026)})</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Plazo 1ª Cuota</span>
              <span className={styles.statValue}>31 Mar</span>
              <span className={styles.statSub}>2ª cuota hasta 31 de agosto</span>
            </div>
          </div>

          <div className={styles.badgeWrap}>
            <SourceBadge
              sourceName={meta.sourceName}
              sourceUrl={meta.sourceUrl}
              fetchedAt={meta.fetchedAt}
              extraNote={sii.resolucion}
            />
          </div>
        </div>
      </section>

      <div className="container">
        <AdSlot variant="below-answer" />

        <section className="section">
          <PermisoExplorer brands={sii.brands} vehicles={sii.vehicles} />
        </section>

        <AdSlot variant="in-content" />

        {/* Top 40 Brands Table & Links */}
        <section className="section" aria-labelledby="marcas-sii-title">
          <div className="section-header">
            <div>
              <h2 id="marcas-sii-title">
                Permiso de Circulación por marca (Top {sii.brands.length} en Chile)
              </h2>
              <p className="section-subtitle">
                Estadísticas calculadas sobre el total de versiones vigentes de cada marca en la
                planilla oficial SII 2026.
              </p>
            </div>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Marca</th>
                  <th className="num">Registros SII</th>
                  <th className="num">Modelos</th>
                  <th className="num">Tasación Mediana</th>
                  <th className="num">Permiso Mín.</th>
                  <th className="num">Permiso Mediano</th>
                  <th className="num">Permiso Máx.</th>
                </tr>
              </thead>
              <tbody>
                {sii.brands.map((b) => (
                  <tr key={b.slug}>
                    <td>
                      <Link href={`/permiso-circulacion/${b.slug}`}>
                        <strong>{b.marca}</strong>
                      </Link>
                    </td>
                    <td className="num">{formatNumber(b.totalRegistros)}</td>
                    <td className="num">{formatNumber(b.totalModelos)}</td>
                    <td className="num">{formatCLP(b.medianTasacion)}</td>
                    <td className="num">{formatCLP(b.minPermiso)}</td>
                    <td className="num">
                      <strong>{formatCLP(b.medianPermiso)}</strong>
                    </td>
                    <td className="num">{formatCLP(b.maxPermiso)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* SOAP 2027 & Payment Checklist */}
        <section className="section" aria-labelledby="soap-guide-title">
          <div className="surface-card-padded">
            <h2 id="soap-guide-title">Guía práctica: Permiso de Circulación y SOAP 2027 en Chile</h2>
            <p style={{ color: "var(--color-text-secondary)" }}>
              El trámite puede hacerse 100% en línea en cualquier municipalidad de Chile (no es
              obligatorio pagar en la comuna de residencia si solicitas traslado). Antes de pagar,
              verifica esta lista de control:
            </p>
            <ul>
              <li>
                <strong>SOAP 2027 obligatorio:</strong> Contrata tu Seguro Obligatorio de Accidentes
                Personales antes de iniciar el pago municipal; las aseguradoras informan la póliza
                en línea mediante la patente.
              </li>
              <li>
                <strong>Revisión Técnica al día:</strong> Verifica que la Planta de Revisión Técnica
                (PRT) y emisión de gases estén vigentes al mes de marzo.
              </li>
              <li>
                <strong>Registro de Multas de Tránsito:</strong> Consulta tu patente en el Registro
                Civil; las multas anotadas al 30 de noviembre deben saldarse junto con el permiso.
              </li>
              <li>
                <strong>Pago en dos cuotas sin interés:</strong> Puedes pagar el 50% hasta el 31 de
                marzo y el 50% restante hasta el 31 de agosto (reajustado por variación del IPC).
              </li>
            </ul>
          </div>
        </section>

        <section className="section">
          <div className="section-header">
            <h2>Preguntas frecuentes sobre el Permiso de Circulación SII</h2>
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

        <AdSlot variant="pre-footer" />
      </div>
    </>
  );
}
