import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import type { ReactNode } from "react";

interface RevealProps {
  children: ReactNode;
  /** delay in seconds before the animation starts */
  delay?: number;
  /** direction to reveal from */
  from?: "bottom" | "left" | "right" | "top";
  /** custom class names */
  className?: string;
  /** use 'once' to only animate first time in view */
  once?: boolean;
}

const variants = {
  hidden: (from: string) => ({
    opacity: 0,
    y: from === "bottom" ? 24  : from === "top" ? -24 : 0,
    x: from === "left"   ? -24 : from === "right" ? 24 : 0,
  }),
  visible: {
    opacity: 1,
    y: 0,
    x: 0,
  },
};

/**
 * Scroll-triggered reveal wrapper.
 * Wraps children in a motion.div that fades+slides in when scrolled into view.
 */
export function Reveal({ children, delay = 0, from = "bottom", className, once = true }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once, margin: "-40px 0px" });

  return (
    <motion.div
      ref={ref}
      custom={from}
      variants={variants}
      initial="hidden"
      animate={inView ? "visible" : "hidden"}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerRevealProps {
  children: ReactNode[];
  staggerDelay?: number;
  from?: "bottom" | "left" | "right";
  className?: string;
}

/**
 * Stagger-reveals an array of children one by one.
 */
export function StaggerReveal({ children, staggerDelay = 0.07, from = "bottom", className }: StaggerRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px 0px" });

  return (
    <div ref={ref} className={className}>
      {children.map((child, i) => (
        <motion.div
          key={i}
          custom={from}
          variants={variants}
          initial="hidden"
          animate={inView ? "visible" : "hidden"}
          transition={{ duration: 0.4, delay: i * staggerDelay, ease: [0.22, 1, 0.36, 1] }}
        >
          {child}
        </motion.div>
      ))}
    </div>
  );
}
