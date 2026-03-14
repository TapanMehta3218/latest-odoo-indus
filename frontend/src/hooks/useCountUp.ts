import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";

/**
 * Animates a number from 0 to `end` when the element enters the viewport.
 */
export function useCountUp(end: number, duration = 1200, decimals = 0) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-30px 0px" });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let startTime: number | null = null;
    const startValue = 0;

    const tick = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startValue + eased * (end - startValue);
      setCount(parseFloat(current.toFixed(decimals)));
      if (progress < 1) requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }, [inView, end, duration, decimals]);

  return { ref, count };
}

/**
 * Formats a count-up number the same way the original value was formatted.
 * Handles: "14,087", "96.5%", "8", "3"
 */
export function formatCountUp(original: string | number, count: number): string {
  const str = String(original);
  if (str.includes("%")) return count.toFixed(1) + "%";
  if (str.includes(",")) return Math.round(count).toLocaleString();
  return String(Math.round(count));
}
