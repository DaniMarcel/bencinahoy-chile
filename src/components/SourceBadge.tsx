import { formatDateTimeES } from "@/lib/utils/format";
import styles from "./SourceBadge.module.css";

interface SourceBadgeProps {
  sourceName: string;
  sourceUrl: string;
  fetchedAt: string;
  isFallback?: boolean;
  extraNote?: string;
}

export function SourceBadge({
  sourceName,
  sourceUrl,
  fetchedAt,
  isFallback = false,
  extraNote,
}: SourceBadgeProps) {
  return (
    <div className={styles.bar}>
      <div className={styles.row}>
        <span className={styles.tag}>Fuente oficial</span>
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.sourceLink}
        >
          {sourceName}
        </a>
        <span
          className={`${styles.status} ${isFallback ? styles.statusFallback : styles.statusLive}`}
        >
          {isFallback ? "Respaldo verificado" : "En vivo"}
        </span>
      </div>
      <div className={styles.meta}>
        <span>
          Actualizado:{" "}
          <time dateTime={fetchedAt} className="mono">
            {formatDateTimeES(fetchedAt)}
          </time>{" "}
          (Chile)
        </span>
        {extraNote ? <span className={styles.note}>· {extraNote}</span> : null}
      </div>
    </div>
  );
}
