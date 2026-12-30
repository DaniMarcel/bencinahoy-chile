import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container" style={{ paddingTop: "4rem", paddingBottom: "4rem" }}>
      <div className="surface-card-padded container-narrow">
        <span className="badge badge-amber">Error 404</span>
        <h1 style={{ marginTop: "0.75rem" }}>Página o estación no encontrada</h1>
        <p style={{ color: "var(--color-text-secondary)" }}>
          La comuna, estación de servicio o marca solicitada no está disponible o cambió de
          identificador en el registro de la CNE o del SII.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", marginTop: "1.25rem" }}>
          <Link href="/" className="btn btn-primary">
            Ir al inicio
          </Link>
          <Link href="/comunas" className="btn btn-outline">
            Buscar por comuna
          </Link>
          <Link href="/permiso-circulacion" className="btn btn-outline">
            Permiso de Circulación SII
          </Link>
        </div>
      </div>
    </div>
  );
}
