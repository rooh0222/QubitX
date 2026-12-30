"use client";

import React from "react";
import { cn } from "@/lib/utils";

/**
 * Official QubitX transparent orbital Q brand mark — floats seamlessly on any background.
 */
export function QubitXLogo({
  size = 34,
  showText = true,
  className,
}: {
  size?: number;
  showText?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <div
        style={{ width: Math.round(size * 1.48), height: size }}
        className="relative shrink-0 flex items-center justify-center"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/qubitx-logo.png"
          alt="QubitX logo"
          className="h-full w-full object-contain drop-shadow-[0_0_10px_rgba(59,130,246,0.35)]"
        />
      </div>
      {showText && (
        <div className="flex flex-col leading-none">
          <span className="text-[17px] font-bold tracking-tight text-white">
            Qubit<span className="text-quantum-gradient">X</span>
          </span>
          <span className="text-[10px] tracking-[0.14em] uppercase text-[#7D8EA3] mt-0.5">
            QMS Testnet
          </span>
        </div>
      )}
    </div>
  );
}
