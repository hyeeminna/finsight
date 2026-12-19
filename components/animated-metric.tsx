"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

interface AnimatedMetricProps {
  value: number | null;
  type: "eok" | "ratio";
  duration?: number;
}

function formatEok(value: number): string {
  const eok = value / 100_000_000;
  if (Math.abs(eok) >= 10_000) {
    return `${(eok / 10_000).toFixed(2)}조`;
  }
  return `${Math.round(eok).toLocaleString("ko-KR")}억`;
}

function formatRatio(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function AnimatedMetric({
  value,
  type,
  duration = 1000,
}: AnimatedMetricProps) {
  const shouldReduceMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState<number>(value ?? 0);

  useEffect(() => {
    if (value === null) return;
    if (shouldReduceMotion) {
      const id = requestAnimationFrame(() => setDisplayValue(value));
      return () => cancelAnimationFrame(id);
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(value * eased);

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayValue(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration, shouldReduceMotion]);

  if (value === null) {
    return <span>N/A</span>;
  }

  return (
    <span>
      {type === "eok" ? formatEok(displayValue) : formatRatio(displayValue)}
    </span>
  );
}
