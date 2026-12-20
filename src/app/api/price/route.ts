import { NextRequest, NextResponse } from "next/server";
import { QMS_SWAP_TOKENS, fetchQwapQuote } from "@/lib/blockchain/qwap";

const KNOWN_COINGECKO_IDS: Record<string, { id: string; name: string; symbol: string }> = {
  btc: { id: "bitcoin", name: "Bitcoin", symbol: "BTC" },
  bitcoin: { id: "bitcoin", name: "Bitcoin", symbol: "BTC" },
  wbtc: { id: "wrapped-bitcoin", name: "Wrapped Bitcoin", symbol: "WBTC" },
  eth: { id: "ethereum", name: "Ethereum", symbol: "ETH" },
  ethereum: { id: "ethereum", name: "Ethereum", symbol: "ETH" },
  weth: { id: "weth", name: "Wrapped Ether", symbol: "WETH" },
  sol: { id: "solana", name: "Solana", symbol: "SOL" },
  solana: { id: "solana", name: "Solana", symbol: "SOL" },
  bnb: { id: "binancecoin", name: "BNB", symbol: "BNB" },
  xrp: { id: "ripple", name: "XRP", symbol: "XRP" },
  doge: { id: "dogecoin", name: "Dogecoin", symbol: "DOGE" },
  dogecoin: { id: "dogecoin", name: "Dogecoin", symbol: "DOGE" },
  ada: { id: "cardano", name: "Cardano", symbol: "ADA" },
  cardano: { id: "cardano", name: "Cardano", symbol: "ADA" },
  avax: { id: "avalanche-2", name: "Avalanche", symbol: "AVAX" },
  matic: { id: "polygon-ecosystem-token", name: "Polygon", symbol: "POL" },
  pol: { id: "polygon-ecosystem-token", name: "Polygon", symbol: "POL" },
  polygon: { id: "polygon-ecosystem-token", name: "Polygon", symbol: "POL" },
  link: { id: "chainlink", name: "Chainlink", symbol: "LINK" },
  dot: { id: "polkadot", name: "Polkadot", symbol: "DOT" },
  trx: { id: "tron", name: "TRON", symbol: "TRX" },
  tron: { id: "tron", name: "TRON", symbol: "TRX" },
  ltc: { id: "litecoin", name: "Litecoin", symbol: "LTC" },
  shib: { id: "shiba-inu", name: "Shiba Inu", symbol: "SHIB" },
  uni: { id: "uniswap", name: "Uniswap", symbol: "UNI" },
  aave: { id: "aave", name: "Aave", symbol: "AAVE" },
  sui: { id: "sui", name: "Sui", symbol: "SUI" },
  ton: { id: "the-open-network", name: "Toncoin", symbol: "TON" },
  pepe: { id: "pepe", name: "Pepe", symbol: "PEPE" },
  arb: { id: "arbitrum", name: "Arbitrum", symbol: "ARB" },
  op: { id: "optimism", name: "Optimism", symbol: "OP" },
  near: { id: "near", name: "NEAR Protocol", symbol: "NEAR" },
  atom: { id: "cosmos", name: "Cosmos", symbol: "ATOM" },
  usdt: { id: "tether", name: "Tether", symbol: "USDT" },
  tether: { id: "tether", name: "Tether", symbol: "USDT" },
  usdc: { id: "usd-coin", name: "USD Coin", symbol: "USDC" },
};

interface PriceItem {
  symbol: string;
  name: string;
  usd: number | null;
  inr: number | null;
  change24h: number | null;
  source: string;
  note?: string;
}

const priceCache = new Map<string, { expiresAt: number; data: PriceItem }>();

async function resolveCoin(query: string): Promise<{ id: string; name: string; symbol: string } | null> {
  const key = query.trim().toLowerCase();
  if (KNOWN_COINGECKO_IDS[key]) return KNOWN_COINGECKO_IDS[key];

  // Dynamic CoinGecko search so literally ANY coin works
  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(key)}`,
      { signal: AbortSignal.timeout(7_000), cache: "no-store" }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      coins?: Array<{ id: string; name: string; symbol: string; market_cap_rank: number | null }>;
    };
    const coins = Array.isArray(data.coins) ? data.coins : [];
    if (coins.length === 0) return null;
    const exact = coins.find(
      (c) => c.symbol.toLowerCase() === key || c.name.toLowerCase() === key
    );
    const best = exact ?? coins[0];
    return { id: best.id, name: best.name, symbol: best.symbol.toUpperCase() };
  } catch {
    return null;
  }
}

async function fetchOnePrice(rawQuery: string): Promise<PriceItem | null> {
  const key = rawQuery.trim().toLowerCase();
  if (!key) return null;

  const cached = priceCache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  // QMS / WQMS: query live verified on-chain QwapRouter rate honestly
  if (key === "qms" || key === "wqms") {
    try {
      const q = await fetchQwapQuote(QMS_SWAP_TOKENS[0], QMS_SWAP_TOKENS[2], "1");
      const rate = Number(q.amountOutFormatted);
      const item: PriceItem = {
        symbol: key.toUpperCase(),
        name: key === "qms" ? "QMS (Testnet)" : "Wrapped QMS (Testnet)",
        usd: Number.isFinite(rate) ? rate : null,
        inr: null,
        change24h: null,
        source: "QwapRouter Testnet Pool",
        note: "Testnet pool rate vs test USDC — QMS Testnet tokens have no real monetary value.",
      };
      priceCache.set(key, { expiresAt: Date.now() + 15_000, data: item });
      return item;
    } catch {
      return {
        symbol: key.toUpperCase(),
        name: "QMS (Testnet)",
        usd: null,
        inr: null,
        change24h: null,
        source: "QMS Testnet",
        note: "Live QWAP pool quote temporarily unavailable.",
      };
    }
  }

  const coin = await resolveCoin(key);
  if (!coin) return null;

  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(coin.id)}&vs_currencies=usd,inr&include_24hr_change=true`,
      { signal: AbortSignal.timeout(7_000), cache: "no-store" }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as Record<
      string,
      { usd?: number; inr?: number; usd_24h_change?: number }
    >;
    const row = data[coin.id];
    if (!row || typeof row.usd !== "number") return null;

    const item: PriceItem = {
      symbol: coin.symbol,
      name: coin.name,
      usd: row.usd,
      inr: typeof row.inr === "number" ? row.inr : null,
      change24h: typeof row.usd_24h_change === "number" ? row.usd_24h_change : null,
      source: "CoinGecko Live",
    };
    priceCache.set(key, { expiresAt: Date.now() + 20_000, data: item });
    return item;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const symbolsParam = req.nextUrl.searchParams.get("coins")?.trim() ?? "";
  if (!symbolsParam) {
    return NextResponse.json({ error: "Provide ?coins=btc,eth" }, { status: 400 });
  }

  const queries = symbolsParam
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 5);

  const results = await Promise.all(queries.map(fetchOnePrice));
  const prices = results.filter((p): p is PriceItem => p !== null);

  return NextResponse.json({
    prices,
    fetchedAt: new Date().toISOString(),
    notFound: queries.filter((_, idx) => results[idx] === null),
  });
}
