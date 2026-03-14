import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring, AnimatePresence } from "framer-motion";

/**
 * CustomCursor — Ember Orange theme
 * - Small sharp dot that follows instantly
 * - Larger trailing ring with spring physics
 * - Grows & changes color on hoverable elements
 * - Shows "click" ripple on mousedown
 */
export function CustomCursor() {
  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  // Spring-physics trailing ring
  const springConfig = { damping: 22, stiffness: 280, mass: 0.6 };
  const ringX = useSpring(mouseX, springConfig);
  const ringY = useSpring(mouseY, springConfig);

  const [isHovering, setIsHovering] = useState(false);
  const [isClicking, setIsClicking] = useState(false);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const rippleId = useRef(0);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };

    const onEnterHoverable = () => setIsHovering(true);
    const onLeaveHoverable = () => setIsHovering(false);

    const onDown = (e: MouseEvent) => {
      setIsClicking(true);
      const id = rippleId.current++;
      setRipples(prev => [...prev, { id, x: e.clientX, y: e.clientY }]);
      setTimeout(() => {
        setRipples(prev => prev.filter(r => r.id !== id));
      }, 700);
    };
    const onUp = () => setIsClicking(false);

    // Attach hover listeners to all interactive elements
    const addListeners = () => {
      const els = document.querySelectorAll<HTMLElement>(
        "a, button, [role='button'], label, input[type='checkbox'], input[type='radio'], [data-cursor-hover]"
      );
      els.forEach(el => {
        el.addEventListener("mouseenter", onEnterHoverable);
        el.addEventListener("mouseleave", onLeaveHoverable);
      });
      return els;
    };

    const els = addListeners();

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);

    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      els.forEach(el => {
        el.removeEventListener("mouseenter", onEnterHoverable);
        el.removeEventListener("mouseleave", onLeaveHoverable);
      });
    };
  }, [mouseX, mouseY]);

  return (
    <>
      {/* ── Dot (instant) ───────────────────────────────── */}
      <motion.div
        style={{ x: mouseX, y: mouseY }}
        className="pointer-events-none fixed z-[9999] top-0 left-0"
      >
        <motion.div
          animate={{
            width:  isHovering ? 8 : 6,
            height: isHovering ? 8 : 6,
            x:      isHovering ? -4 : -3,
            y:      isHovering ? -4 : -3,
            backgroundColor: isClicking
              ? "hsl(24 95% 35%)"
              : "hsl(24 95% 50%)",
            boxShadow: isHovering
              ? "0 0 8px 2px hsl(24 95% 50% / 0.6)"
              : "0 0 4px 1px hsl(24 95% 50% / 0.3)",
          }}
          transition={{ duration: 0.12 }}
          className="rounded-full"
        />
      </motion.div>

      {/* ── Trailing ring (spring) ───────────────────────── */}
      <motion.div
        style={{ x: ringX, y: ringY }}
        className="pointer-events-none fixed z-[9998] top-0 left-0"
      >
        <motion.div
          animate={{
            width:   isHovering ? 40 : 28,
            height:  isHovering ? 40 : 28,
            x:       isHovering ? -20 : -14,
            y:       isHovering ? -20 : -14,
            opacity: isHovering ? 0.7 : 0.45,
            borderColor: isHovering
              ? "hsl(24 95% 50%)"
              : "hsl(24 95% 50% / 0.5)",
            backgroundColor: isHovering
              ? "hsl(24 95% 50% / 0.08)"
              : "transparent",
          }}
          transition={{ duration: 0.2 }}
          className="rounded-full border-2"
          style={{ borderColor: "hsl(24 95% 50% / 0.5)" }}
        />
      </motion.div>

      {/* ── Click ripples ───────────────────────────────── */}
      <AnimatePresence>
        {ripples.map(r => (
          <motion.div
            key={r.id}
            initial={{ width: 0, height: 0, x: r.x, y: r.y, opacity: 0.6 }}
            animate={{ width: 80, height: 80, x: r.x - 40, y: r.y - 40, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: "easeOut" }}
            className="pointer-events-none fixed z-[9997] top-0 left-0 rounded-full border border-primary"
            style={{ borderColor: "hsl(24 95% 50%)" }}
          />
        ))}
      </AnimatePresence>
    </>
  );
}
