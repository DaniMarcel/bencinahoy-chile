import Link from "next/link";
import { SITE_CONFIG } from "@/lib/config/site";
import styles from "./Header.module.css";

const NAV_LINKS = [
  { href: "/comunas", label: "Comunas" },
  { href: "/combustible/93", label: "Combustibles" },
  { href: "/permiso-circulacion", label: "Permiso SII" },
  { href: "/calculadora-viaje", label: "Calculadora Viaje" },
  { href: "/fuentes", label: "Fuentes" },
];

export function Header() {
  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link href="/" className={styles.brand} aria-label={`${SITE_CONFIG.name} — Inicio`}>
          <span className={styles.mark} aria-hidden="true">
            BH
          </span>
          <span className={styles.brandText}>
            <span className={styles.brandName}>{SITE_CONFIG.name}</span>
            <span className={styles.brandSub}>CNE + SII en vivo</span>
          </span>
        </Link>

        <nav aria-label="Navegación principal" className={styles.nav}>
          {NAV_LINKS.map((item) => (
            <Link key={item.href} href={item.href} className={styles.navLink}>
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
