"use client";

import React from "react";
import { cn } from "@/lib/utils";

const TOKEN_LOGO_MAP: Record<string, { src: string; rounded: string; bg?: string }> = {
  QMS: { src: "/assets/tokens/qms.png", rounded: "rounded-lg", bg: "bg-[#6C5CE7]" },
  WQMS: { src: "/assets/tokens/qms.png", rounded: "rounded-full", bg: "bg-[#6C5CE7]" },
  USDC: { src: "/assets/tokens/usdc.png", rounded: "rounded-full", bg: "bg-white" },
  USDT: { src: "/assets/tokens/usdt.png", rounded: "rounded-full", bg: "bg-white" },
  WETH: { src: "/assets/tokens/weth.png", rounded: "rounded-full", bg: "bg-white" },
  ETH: { src: "/assets/tokens/weth.png", rounded: "rounded-full", bg: "bg-white" },
  WBTC: { src: "/assets/tokens/wbtc.png", rounded: "rounded-full", bg: "bg-white" },
  BTC: { src: "/assets/tokens/wbtc.png", rounded: "rounded-full", bg: "bg-white" },
};

const FALLBACK_COLORS: Record<string, string> = {
  SOL: "from-[#9945FF] to-[#14F195]",
  BNB: "from-[#F0B90B] to-[#D99B00]",
  DOGE: "from-[#C2A633] to-[#9F8520]",
  MATIC: "from-[#8247E5] to-[#5B2EC4]",
  POL: "from-[#8247E5] to-[#5B2EC4]",
};

export function TokenIcon({
  symbol,
  size = 24,
  className,
  showWrapRing = false,
}: {
  symbol: string;
  size?: number;
  className?: string;
  showWrapRing?: boolean;
}) {
  const key = symbol.toUpperCase();
  const meta = TOKEN_LOGO_MAP[key];

  if (meta) {
    return (
      <span
        style={{ width: size, height: size }}
        className={cn(
          "relative inline-flex shrink-0 items-center justify-center overflow-hidden select-none",
          meta.rounded,
          meta.bg,
          (showWrapRing || key === "WQMS") && "ring-2 ring-[#60A5FA]/75",
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={meta.src}
          alt={`${key} logo`}
          width={size}
          height={size}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  const grad = FALLBACK_COLORS[key] ?? "from-[#2563EB] to-[#60A5FA]";
  return (
    <span
      style={{ width: size, height: size, fontSize: Math.max(8, Math.round(size * 0.36)) }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-bold text-white select-none",
        grad,
        className
      )}
    >
      {key.slice(0, 2)}
    </span>
  );
}

export function QmsNetworkIcon({
  size = 18,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      style={{ width: size, height: size }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[5px] shadow-sm select-none",
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/tokens/qms.png"
        alt="QMS Testnet"
        width={size}
        height={size}
        className="h-full w-full object-cover"
      />
    </span>
  );
}

export interface WalletBrandItem {
  id: string;
  name: string;
  src?: string;
  keywords: string[];
  bg?: string;
}

export const SUPPORTED_WALLET_BRANDS: WalletBrandItem[] = [
  {
    id: "metamask",
    name: "MetaMask",
    src: "/assets/wallets/metamask.jpg",
    keywords: ["metamask"],
    bg: "bg-white",
  },
  {
    id: "rabby",
    name: "Rabby",
    src: "/assets/wallets/rabby.png",
    keywords: ["rabby"],
    bg: "bg-[#7C8CFF]",
  },
  {
    id: "walletconnect",
    name: "WalletConnect",
    src: "/assets/wallets/walletconnect.png",
    keywords: ["walletconnect"],
    bg: "bg-[#2563EB]",
  },
  {
    id: "coinbase",
    name: "Coinbase Wallet",
    src: "/assets/wallets/coinbase.png",
    keywords: ["coinbase"],
    bg: "bg-white",
  },
  {
    id: "brave",
    name: "Brave Wallet",
    src: "/assets/wallets/brave.png",
    keywords: ["brave"],
    bg: "bg-white",
  },
  {
    id: "trust",
    name: "Trust Wallet",
    src: "/assets/wallets/trust.png",
    keywords: ["trust"],
    bg: "bg-white",
  },
  {
    id: "rainbow",
    name: "Rainbow",
    keywords: ["rainbow"],
  },
];

export function matchWalletBrand(name?: string | null): WalletBrandItem | null {
  if (!name) return null;
  const lower = name.toLowerCase();
  return (
    SUPPORTED_WALLET_BRANDS.find((w) =>
      w.keywords.some((kw) => lower.includes(kw))
    ) ?? null
  );
}

export function WalletLogoIcon({
  id,
  name,
  size = 32,
  rounded = "rounded-full",
  className,
}: {
  id?: string;
  name?: string | null;
  size?: number;
  rounded?: string;
  className?: string;
}) {
  const brand =
    (id ? SUPPORTED_WALLET_BRANDS.find((w) => w.id === id) : null) ??
    matchWalletBrand(name);

  if (brand?.id === "rainbow") {
    return (
      <span
        style={{ width: size, height: size }}
        className={cn(
          "inline-flex shrink-0 items-center justify-center overflow-hidden bg-[#001E59] shadow-sm select-none",
          rounded,
          className
        )}
        title={brand.name}
      >
        <svg viewBox="0 0 36 36" className="h-[74%] w-[74%]" aria-hidden="true">
          <path d="M5 24C5 14.611 12.611 7 22 7h2v5h-2c-6.627 0-12 5.373-12 12v2H5v-2z" fill="#FF494A" />
          <path d="M9 24c0-7.18 5.82-13 13-13h2v4.5h-2c-4.694 0-8.5 3.806-8.5 8.5v2H9v-2z" fill="#FFB000" />
          <path d="M13 24c0-4.97 4.03-9 9-9h2v4h-2a5 5 0 0 0-5 5v2h-4v-2z" fill="#00D36B" />
          <path d="M17 24a5 5 0 0 1 5-5h2v3h-2a2 2 0 0 0-2 2v2h-3v-2z" fill="#17A1FA" />
        </svg>
      </span>
    );
  }

  if (brand?.src) {
    return (
      <span
        style={{ width: size, height: size }}
        className={cn(
          "inline-flex shrink-0 items-center justify-center overflow-hidden select-none",
          brand.bg ?? "bg-white",
          rounded,
          className
        )}
        title={brand.name}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={brand.src}
          alt={brand.name}
          width={size}
          height={size}
          className={cn(
            "h-full w-full",
            brand.id === "metamask" || brand.id === "brave" || brand.id === "trust"
              ? "object-contain p-[13%]"
              : "object-cover"
          )}
        />
      </span>
    );
  }

  return (
    <span
      style={{ width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.36)) }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center bg-[#EFF6FF] border border-[#BFDBFE] font-bold text-[#1D4ED8] select-none",
        rounded,
        className
      )}
    >
      {(name ?? "W").slice(0, 1).toUpperCase()}
    </span>
  );
}
