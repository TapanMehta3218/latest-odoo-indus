import { type ReactNode } from "react";
import { useTheme } from "./ThemeProvider";

/**
 * Ambient background layer — subtle orange orb + dot grid.
 * Renders behind all content, position:fixed.
 */
export function AmbientBackground() {
  const { theme } = useTheme();

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Dot grid */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: theme === "dark"
            ? "radial-gradient(circle, hsl(24 30% 30% / 0.18) 1px, transparent 1px)"
            : "radial-gradient(circle, hsl(24 50% 70% / 0.18) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      {/* Top-right large ambient orb */}
      <div
        className="absolute -top-32 -right-32 h-[520px] w-[520px] rounded-full opacity-[0.07]"
        style={{
          background: "radial-gradient(circle at center, hsl(24 95% 50%), transparent 70%)",
          filter: "blur(60px)",
        }}
      />

      {/* Bottom-left smaller orb */}
      <div
        className="absolute -bottom-24 -left-16 h-[320px] w-[320px] rounded-full opacity-[0.05]"
        style={{
          background: "radial-gradient(circle at center, hsl(28 100% 58%), transparent 70%)",
          filter: "blur(50px)",
        }}
      />

      {/* Centre vignette for depth */}
      {theme === "dark" && (
        <div
          className="absolute inset-0"
          style={{
            background: "radial-gradient(ellipse 80% 60% at 50% 0%, transparent, hsl(20 12% 6% / 0.4))",
          }}
        />
      )}
    </div>
  );
}
