"use client";

import { useEffect, useRef } from "react";
import styles from "./AdSlot.module.css";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export type AdSlotVariant = "below-answer" | "in-content" | "sidebar" | "pre-footer";

interface AdSlotProps {
  variant: AdSlotVariant;
  slotId?: string;
}

const ADSENSE_ID = process.env.NEXT_PUBLIC_ADSENSE_ID?.trim() || "";

/**
 * CLS=0 AdSense slot gated strictly by NEXT_PUBLIC_ADSENSE_ID.
 * When unset, renders null (zero reserved blank space, zero external scripts).
 */
export function AdSlot({ variant, slotId }: AdSlotProps) {
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!ADSENSE_ID || pushedRef.current) return;
    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense script blocked or not yet initialized
    }
  }, []);

  if (!ADSENSE_ID) {
    return null;
  }

  const variantClass =
    variant === "below-answer"
      ? styles.belowAnswer
      : variant === "sidebar"
        ? styles.sidebar
        : variant === "pre-footer"
          ? styles.preFooter
          : styles.inContent;

  return (
    <aside
      aria-label="Publicidad"
      className={`${styles.wrapper} ${variantClass}`}
    >
      <span className={styles.label}>Publicidad</span>
      <ins
        className="adsbygoogle"
        style={{ display: "block", width: "100%" }}
        data-ad-client={ADSENSE_ID}
        {...(slotId ? { "data-ad-slot": slotId } : {})}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
