import { ImageResponse } from "next/og";
import { getSnapshotCneDataset } from "@/lib/data/cne";
import { formatCLP, formatNumber } from "@/lib/utils/format";

export const alt = "BencinaHoy Chile — Precios de bencina, diésel y parafina hoy + Permiso SII";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  const cne = getSnapshotCneDataset();
  const p93 = formatCLP(cne.national["93"].avg);
  const pDiesel = formatCLP(cne.national.diesel.avg);
  const pParafina = formatCLP(cne.national.parafina.avg);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#181D23",
          color: "#F7F8FA",
          padding: "56px 64px",
          fontFamily: "sans-serif",
          borderBottom: "14px solid #1D5BFF",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                width: "56px",
                height: "56px",
                background: "#1D5BFF",
                borderRadius: "8px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: "26px",
                color: "#FFFFFF",
              }}
            >
              BH
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                BencinaHoy Chile
              </span>
              <span style={{ fontSize: "16px", color: "#B8C2CF" }}>
                Datos oficiales CNE Bencina en Línea + Tasación Fiscal SII
              </span>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              fontSize: "18px",
              fontWeight: 700,
              color: "#5EEAD4",
              background: "#242B34",
              padding: "10px 18px",
              borderRadius: "6px",
              border: "1px solid #384454",
            }}
          >
            {`${formatNumber(cne.stations.length)} estaciones · ${cne.comunas.length} comunas`}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ display: "flex", fontSize: "54px", fontWeight: 800, lineHeight: 1.1, letterSpacing: "-0.03em" }}>
            Bencina, Diésel y Parafina más barata hoy por comuna
          </div>
          <div style={{ display: "flex", fontSize: "24px", color: "#B8C2CF" }}>
            Compara surtidores en vivo en las 16 regiones de Chile y calcula tu Permiso de Circulación SII.
          </div>
        </div>

        <div style={{ display: "flex", gap: "24px" }}>
          <div
            style={{
              flex: 1,
              background: "#242B34",
              borderRadius: "10px",
              padding: "20px 24px",
              display: "flex",
              flexDirection: "column",
              borderTop: "4px solid #0D8A52",
            }}
          >
            <span style={{ fontSize: "16px", color: "#B8C2CF" }}>Promedio Bencina 93</span>
            <span style={{ fontSize: "40px", fontWeight: 800, color: "#FFFFFF" }}>{`${p93}/L`}</span>
          </div>
          <div
            style={{
              flex: 1,
              background: "#242B34",
              borderRadius: "10px",
              padding: "20px 24px",
              display: "flex",
              flexDirection: "column",
              borderTop: "4px solid #1D5BFF",
            }}
          >
            <span style={{ fontSize: "16px", color: "#B8C2CF" }}>Promedio Diésel</span>
            <span style={{ fontSize: "40px", fontWeight: 800, color: "#FFFFFF" }}>{`${pDiesel}/L`}</span>
          </div>
          <div
            style={{
              flex: 1,
              background: "#242B34",
              borderRadius: "10px",
              padding: "20px 24px",
              display: "flex",
              flexDirection: "column",
              borderTop: "4px solid #D97706",
            }}
          >
            <span style={{ fontSize: "16px", color: "#B8C2CF" }}>Promedio Parafina</span>
            <span style={{ fontSize: "40px", fontWeight: 800, color: "#FFFFFF" }}>{`${pParafina}/L`}</span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
