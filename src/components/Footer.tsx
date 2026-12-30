import Link from "next/link";
import { SITE_CONFIG } from "@/lib/config/site";
import styles from "./Footer.module.css";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.grid}>
          <div className={styles.col}>
            <div className={styles.brandTitle}>{SITE_CONFIG.name}</div>
            <p className={styles.desc}>
              Monitor independiente de precios de combustibles en Chile (bencina 93, 95, 97, diésel,
              parafina, GLP y GNC) y consulta de tasación fiscal y permiso de circulación con datos
              públicos de la CNE y el SII.
            </p>
            <p className={styles.hubLinkWrap}>
              Parte de la red{" "}
              <a href={SITE_CONFIG.hubUrl} target="_blank" rel="noopener noreferrer">
                {SITE_CONFIG.hubName} — Portal de Datos Abiertos de Chile
              </a>
            </p>
          </div>

          <div className={styles.col}>
            <h3 className={styles.heading}>Combustibles</h3>
            <ul className={styles.list}>
              <li>
                <Link href="/combustible/93">Bencina 93 hoy</Link>
              </li>
              <li>
                <Link href="/combustible/95">Bencina 95 hoy</Link>
              </li>
              <li>
                <Link href="/combustible/97">Bencina 97 hoy</Link>
              </li>
              <li>
                <Link href="/combustible/diesel">Petróleo Diésel hoy</Link>
              </li>
              <li>
                <Link href="/combustible/parafina">Parafina (Kerosene) hoy</Link>
              </li>
              <li>
                <Link href="/comunas">Todas las comunas (312)</Link>
              </li>
            </ul>
          </div>

          <div className={styles.col}>
            <h3 className={styles.heading}>Herramientas y SII</h3>
            <ul className={styles.list}>
              <li>
                <Link href="/permiso-circulacion">Permiso de Circulación SII</Link>
              </li>
              <li>
                <Link href="/calculadora-viaje">Calculadora de Viaje en Auto</Link>
              </li>
              <li>
                <Link href="/region/metropolitana-de-santiago">Precios Región Metropolitana</Link>
              </li>
              <li>
                <Link href="/region/valparaiso">Precios Región de Valparaíso</Link>
              </li>
              <li>
                <Link href="/region/del-biobio">Precios Región del Biobío</Link>
              </li>
              <li>
                <Link href="/api/v1/combustibles">API Pública JSON (v1)</Link>
              </li>
            </ul>
          </div>

          <div className={styles.col}>
            <h3 className={styles.heading}>Transparencia y Legal</h3>
            <ul className={styles.list}>
              <li>
                <Link href="/acerca">Acerca del proyecto</Link>
              </li>
              <li>
                <Link href="/fuentes">Fuentes oficiales y metodología</Link>
              </li>
              <li>
                <Link href="/contacto">Contacto y correcciones</Link>
              </li>
              <li>
                <Link href="/privacidad">Política de Privacidad</Link>
              </li>
              <li>
                <Link href="/terminos">Términos de Uso</Link>
              </li>
              <li>
                <Link href="/llms.txt">llms.txt (AI / GEO)</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className={styles.disclaimer}>
          <strong>Aviso de independencia:</strong> Portal independiente de datos abiertos. No
          afiliado al Gobierno de Chile, la Comisión Nacional de Energía (CNE), ENAP ni al Servicio
          de Impuestos Internos (SII). Los precios y tasaciones son referenciales y provienen de
          fuentes públicas oficiales citadas en cada página; verifique el precio final en el surtidor
          o en su municipalidad.
        </div>

        <div className={styles.bottom}>
          <span>© {year} {SITE_CONFIG.name} · Red {SITE_CONFIG.hubName}</span>
          <span>Datos públicos CNE &amp; SII Chile · Formato es-CL</span>
        </div>
      </div>
    </footer>
  );
}
