import Link from "next/link";
import { AdSlot } from "@/components/AdSlot";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { SourceBadge } from "@/components/SourceBadge";
import { TripCalculator } from "@/components/TripCalculator";
import { getCneDataset } from "@/lib/data/cne";
import { PRESET_CHILE_ROUTES } from "@/lib/data/routes-chile";
import { buildFaqJsonLd, buildSoftwareAppJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatCLP, formatDateES } from "@/lib/utils/format";
import styles from "@/styles/pages.module.css";

export const revalidate = 1800;

export const metadata = buildMetadata({
  title: "Calculadora de Gasto de Bencina para Viajes en Chile — Rutas y Peajes",
  description:
    "Calcula cuánto gastas en bencina y peajes viajando en auto por Chile (Santiago–Viña del Mar, Concepción, La Serena, Temuco, Puerto Montt) usando los precios promedio CNE de hoy.",
  path: "/calculadora-viaje",
  keywords: [
    "cuanto gasto en bencina",
    "calculadora bencina viaje chile",
    "costo viaje santiago vina del mar",
    "costo viaje santiago concepcion",
    "calculadora consumo combustible chile",
  ],
});

export default async function CalculadoraViajePage() {
  const { data: cne, meta } = await getCneDataset();

  const nationalAvgPrices = {
    "93": cne.national["93"].avg,
    "95": cne.national["95"].avg,
    "97": cne.national["97"].avg,
    diesel: cne.national.diesel.avg,
  };

  const faqs = [
    {
      question: "¿Cómo se calcula el costo en bencina de un viaje en auto por Chile?",
      answer:
        "Se divide la distancia total en kilómetros por el rendimiento real en carretera de tu vehículo (km/L) para obtener los litros necesarios, y se multiplica por el precio vigente del litro de combustible (bencina 93, 95, 97 o diésel) según la CNE, sumando los peajes de la ruta.",
    },
    {
      question: "¿Cuánto cuesta en bencina viajar de Santiago a Viña del Mar hoy?",
      answer: `Para los 120 km por Ruta 68 (240 km ida y vuelta), un auto con rendimiento de 14 km/L consume aproximadamente 17,1 litros. Con el promedio nacional de bencina 93 hoy (${formatCLP(nationalAvgPrices["93"])}/L), el gasto en combustible ida y vuelta es cercano a ${formatCLP(Math.round((240 / 14) * nationalAvgPrices["93"]))}, más peajes.`,
    },
    {
      question: "¿Cuánto se gasta en bencina de Santiago a Concepción o La Serena?",
      answer: `A 14 km/L y con bencina 93 a ${formatCLP(nationalAvgPrices["93"])}/L: Santiago–Concepción (500 km solo ida) requiere ~35,7 L (${formatCLP(Math.round((500 / 14) * nationalAvgPrices["93"]))} solo ida), mientras que Santiago–La Serena (472 km solo ida) requiere ~33,7 L (${formatCLP(Math.round((472 / 14) * nationalAvgPrices["93"]))} solo ida).`,
    },
  ];

  return (
    <>
      <JsonLd
        data={[
          buildSoftwareAppJsonLd({
            name: "Calculadora de Viaje en Bencina y Diésel Chile",
            description:
              "Estima consumo en litros, costo de combustible con precios CNE en vivo y peajes referenciales en carreteras de Chile.",
            path: "/calculadora-viaje",
            applicationCategory: "TravelApplication",
          }),
          buildFaqJsonLd(faqs),
        ]}
      />

      <section className={styles.pageHeader}>
        <div className="container">
          <Breadcrumbs
            items={[
              { name: "Inicio", path: "/" },
              { name: "Calculadora de Viaje", path: "/calculadora-viaje" },
            ]}
          />
          <span className={styles.kicker}>PRECIOS CNE EN VIVO · RUTAS DE CHILE</span>
          <h1>Calculadora de Gasto en Bencina y Viaje por Chile</h1>

          <div className="answer-capsule">
            Calcula tu presupuesto de combustible y peajes al{" "}
            <strong>{formatDateES(meta.fetchedAt)}</strong> con los promedios oficiales CNE de hoy:
            Bencina 93 a <strong className="mono">{formatCLP(nationalAvgPrices["93"])}/L</strong>,
            Bencina 95 a <strong className="mono">{formatCLP(nationalAvgPrices["95"])}/L</strong>,
            Bencina 97 a <strong className="mono">{formatCLP(nationalAvgPrices["97"])}/L</strong> y
            Diésel a <strong className="mono">{formatCLP(nationalAvgPrices.diesel)}/L</strong>.
          </div>

          <div className={styles.badgeWrap}>
            <SourceBadge
              sourceName={meta.sourceName}
              sourceUrl="https://www.bencinaenlinea.cl"
              fetchedAt={meta.fetchedAt}
              isFallback={meta.isFallback}
            />
          </div>
        </div>
      </section>

      <div className="container">
        <AdSlot variant="below-answer" />

        <section className="section">
          <TripCalculator nationalAvgPrices={nationalAvgPrices} />
        </section>

        <AdSlot variant="in-content" />

        {/* Pre-rendered SSR Reference Table for SEO & AI Overviews */}
        <section className="section" aria-labelledby="rutas-table-title">
          <div className="section-header">
            <div>
              <h2 id="rutas-table-title">
                Costo referencial de rutas interurbanas en Chile (auto 14 km/L, bencina 93 hoy)
              </h2>
              <p className="section-subtitle">
                Cálculo automático solo ida e ida/vuelta con promedio nacional de bencina 93 (
                {formatCLP(nationalAvgPrices["93"])}/L) y diésel (
                {formatCLP(nationalAvgPrices.diesel)}/L).
              </p>
            </div>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ruta</th>
                  <th>Carretera</th>
                  <th className="num">Distancia (ida)</th>
                  <th className="num">Litros (14 km/L)</th>
                  <th className="num">Bencina 93 (ida)</th>
                  <th className="num">Diésel (ida)</th>
                  <th className="num">Peajes aprox. (ida)</th>
                </tr>
              </thead>
              <tbody>
                {PRESET_CHILE_ROUTES.map((r) => {
                  const liters = r.distanceKm / 14;
                  const cost93 = Math.round(liters * nationalAvgPrices["93"]);
                  const costDiesel = Math.round(liters * nationalAvgPrices.diesel);
                  return (
                    <tr key={r.id}>
                      <td>
                        <strong>{r.label}</strong>
                      </td>
                      <td>{r.highway}</td>
                      <td className="num">{r.distanceKm} km</td>
                      <td className="num">{liters.toFixed(1)} L</td>
                      <td className="num">
                        <strong>{formatCLP(cost93)}</strong>
                      </td>
                      <td className="num">{formatCLP(costDiesel)}</td>
                      <td className="num">{formatCLP(r.approxTollsClp)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="section">
          <div className="section-header">
            <h2>Preguntas frecuentes sobre gastos de viaje en auto</h2>
            <Link href="/comunas" className="btn btn-outline">
              Buscar bencina barata en tu ruta →
            </Link>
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
