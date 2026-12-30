import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SITE_CONFIG } from "@/lib/config/site";
import { buildMetadata } from "@/lib/seo/metadata";
import styles from "@/styles/pages.module.css";

export const metadata = buildMetadata({
  title: "Términos y Condiciones de Uso",
  description:
    "Condiciones de uso, exención de responsabilidad y alcance informativo de los precios de combustibles CNE y tasaciones SII publicados en BencinaHoy Chile.",
  path: "/terminos",
});

export default function TerminosPage() {
  return (
    <>
      <section className={styles.pageHeader}>
        <div className="container container-narrow">
          <Breadcrumbs
            items={[
              { name: "Inicio", path: "/" },
              { name: "Términos de Uso", path: "/terminos" },
            ]}
          />
          <span className={styles.kicker}>CONDICIONES LEGALES</span>
          <h1>Términos y Condiciones de Uso</h1>
        </div>
      </section>

      <div className="container container-narrow section">
        <article className="prose">
          <p>
            Al acceder y utilizar <strong>{SITE_CONFIG.name}</strong>, aceptas los siguientes
            términos de uso de carácter informativo y no vinculante.
          </p>

          <h2>1. Naturaleza estrictamente referencial</h2>
          <p>
            Todos los precios de combustibles (gasolina 93, 95, 97, petróleo diésel, parafina, GLP y
            GNC), promedios comunales, estimaciones de consumo en carretera y cálculos de tasación
            fiscal o Permiso de Circulación publicados en este portal tienen carácter{" "}
            <strong>exclusivamente informativo y referencial</strong>.
          </p>
          <ul>
            <li>
              El precio definitivo de venta de combustible es siempre el exhibido físicamente en el
              tótem y surtidor de cada estación de servicio al momento de la carga.
            </li>
            <li>
              El monto definitivo a pagar por concepto de Permiso de Circulación es determinado
              exclusivamente por la municipalidad correspondiente conforme a la nómina oficial
              vigente del Servicio de Impuestos Internos (SII), el valor oficial de la UTM y los
              eventuales beneficios o multas asociadas a la patente.
            </li>
          </ul>

          <h2>2. Ausencia de afiliación estatal</h2>
          <p>
            {SITE_CONFIG.name} es un sitio web independiente de datos abiertos y no mantiene vínculo
            contractual ni institucional con la CNE, ENAP, el SII ni ninguna municipalidad o marca
            distribuidora de combustibles. Las marcas comerciales mencionadas (como Copec, Shell,
            Aramco, Petrobras o marcas automotrices) pertenecen a sus respectivos titulares y se
            citan únicamente con fines descriptivos de información al consumidor.
          </p>

          <h2>3. Exención de responsabilidad</h2>
          <p>
            Aunque realizamos esfuerzos técnicos continuos para refrescar y validar automáticamente
            los datos oficiales, no garantizamos la ausencia de desfases horarios, errores de carga
            provenientes de las fuentes públicas ni interrupciones temporales de los servicios de
            origen. En ningún caso los administradores de {SITE_CONFIG.name} serán responsables por
            decisiones económicas, gastos de viaje o trámites tributarios realizados exclusivamente
            sobre la base de estas estimaciones.
          </p>

          <h2>4. Uso de la API pública</h2>
          <p>
            Los endpoints públicos bajo <code>/api/v1/*</code> pueden consultarse con atribución a{" "}
            {SITE_CONFIG.name} y a las fuentes oficiales chilenas (CNE y SII), sujetos a uso
            razonable sin sobrecargar el servicio.
          </p>
        </article>
      </div>
    </>
  );
}
