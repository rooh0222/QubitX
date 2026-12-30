"use client";

import React from "react";
import { motion } from "framer-motion";

/**
 * Pure transparent floating hero emblem with animated emerald-cyan-violet aura.
 * Zero box, zero border, zero black background.
 */
export function QubitXCrest() {
  return (
    <div className="relative flex items-center justify-center w-full max-w-[440px] aspect-[1060/630] select-none">
      {/* Subtle ambient glow floating right behind the orbital Q */}
      <motion.div
        aria-hidden="true"
        animate={{ opacity: [0.28, 0.48, 0.28], scale: [0.95, 1.05, 0.95] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -inset-4 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 38% 48%, rgba(96,165,250,0.45) 0%, rgba(14,165,233,0.32) 45%, rgba(168,85,247,0.42) 78%, transparent 100%)",
        }}
      />

      {/* True alpha-transparent PNG floating directly on the hexagonal lattice */}
      <motion.img
        src="/qubitx-logo.png"
        alt="QubitX orbital emblem"
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1, y: [0, -7, 0] }}
        transition={{
          opacity: { duration: 0.45 },
          scale: { duration: 0.45 },
          y: { duration: 5.5, repeat: Infinity, ease: "easeInOut" },
        }}
        className="relative z-10 h-full w-full object-contain drop-shadow-[0_0_32px_rgba(59,130,246,0.32)]"
      />
    </div>
  );
}
