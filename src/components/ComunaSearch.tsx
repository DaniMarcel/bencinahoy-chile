"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { formatCLP } from "@/lib/utils/format";
import styles from "./ComunaSearch.module.css";

export interface ComunaSearchItem {
  name: string;
  slug: string;
  regionName: string;
  stationCount: number;
  min93: number | null;
}

interface ComunaSearchProps {
  comunas: ComunaSearchItem[];
  placeholder?: string;
  initialQuery?: string;
}

function normalize(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function ComunaSearch({
  comunas,
  placeholder = "Busca tu comuna (ej: Santiago, Las Condes, Viña del Mar, Concepción...)",
  initialQuery = "",
}: ComunaSearchProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (initialQuery || typeof window === "undefined") return;
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) {
      setQuery(q);
      setFocused(true);
    }
  }, [initialQuery]);

  const matches = useMemo(() => {
    const q = normalize(query);
    if (!q) return comunas.slice(0, 8);
    return comunas
      .filter((c) => normalize(c.name).includes(q) || normalize(c.regionName).includes(q))
      .slice(0, 10);
  }, [comunas, query]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (matches.length > 0) {
      router.push(`/comuna/${matches[0].slug}`);
    }
  }

  return (
    <div className={styles.wrap}>
      <form onSubmit={handleSubmit} className={styles.form} role="search">
        <label htmlFor="comuna-search-input" className="sr-only">
          Buscar comuna en Chile
        </label>
        <input
          id="comuna-search-input"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 180)}
          placeholder={placeholder}
          autoComplete="off"
          className={styles.input}
        />
        <button type="submit" className={styles.submit}>
          Ver precios
        </button>
      </form>

      {focused && matches.length > 0 ? (
        <ul className={styles.dropdown} role="listbox" aria-label="Comunas sugeridas">
          {matches.map((c) => (
            <li key={c.slug} role="option" aria-selected={false}>
              <Link href={`/comuna/${c.slug}`} className={styles.option}>
                <div>
                  <span className={styles.optionName}>{c.name}</span>
                  <span className={styles.optionRegion}>{c.regionName}</span>
                </div>
                <div className={styles.optionRight}>
                  {c.min93 ? (
                    <span className={styles.optionPrice}>93 desde {formatCLP(c.min93)}</span>
                  ) : null}
                  <span className={styles.optionCount}>{c.stationCount} est.</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
