import { createPublicClient, http, type PublicClient } from "viem";
import {
  QMS_TESTNET_CHAIN_ID,
  getConfiguredRpcUrl,
  qmsTestnet,
} from "./qms-chain";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const rpcCache = new Map<string, CacheEntry<unknown>>();

export function getCached<T>(key: string): T | undefined {
  const entry = rpcCache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    rpcCache.delete(key);
    return undefined;
  }
  return entry.value as T;
}

export function setCached<T>(key: string, value: T, ttlMs: number): void {
  rpcCache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function clearRpcCache(): void {
  rpcCache.clear();
}

export function createQmsPublicClient(rpcUrlOverride?: string): PublicClient {
  const rpcUrl =
    rpcUrlOverride && rpcUrlOverride.trim().length > 0
      ? rpcUrlOverride.trim()
      : getConfiguredRpcUrl();

  return createPublicClient({
    chain: qmsTestnet,
    transport: http(rpcUrl, {
      timeout: 10_000,
      retryCount: 2,
      retryDelay: 500,
    }),
  });
}

let defaultClient: PublicClient | null = null;
let cachedRpcUrl = "";

export function getQmsPublicClient(rpcUrlOverride?: string): PublicClient {
  const targetUrl =
    rpcUrlOverride && rpcUrlOverride.trim().length > 0
      ? rpcUrlOverride.trim()
      : getConfiguredRpcUrl();

  if (!defaultClient || cachedRpcUrl !== targetUrl) {
    defaultClient = createQmsPublicClient(targetUrl);
    cachedRpcUrl = targetUrl;
  }
  return defaultClient;
}

/**
 * Verifies programmatically that the RPC endpoint responds with the exact
 * expected QMS Testnet Chain ID (19480) before enabling blockchain operations.
 */
export async function verifyRpcChainId(
  rpcUrlOverride?: string,
  expectedChainId = QMS_TESTNET_CHAIN_ID
): Promise<{ ok: boolean; chainId: number | null; latencyMs: number; error: string | null }> {
  const targetUrl =
    rpcUrlOverride && rpcUrlOverride.trim().length > 0
      ? rpcUrlOverride.trim()
      : getConfiguredRpcUrl();
  const cacheKey = `chainId:${targetUrl}`;
  const cached = getCached<{ ok: boolean; chainId: number | null; latencyMs: number; error: string | null }>(
    cacheKey
  );
  if (cached && cached.ok) return cached;

  const start = performance.now();
  try {
    const client = getQmsPublicClient(targetUrl);
    const chainId = await client.getChainId();
    const latencyMs = Math.round(performance.now() - start);
    if (chainId !== expectedChainId) {
      return {
        ok: false,
        chainId,
        latencyMs,
        error: `Chain ID mismatch: RPC returned ${chainId}, expected QMS Testnet (${expectedChainId}).`,
      };
    }
    const result = { ok: true, chainId, latencyMs, error: null };
    setCached(cacheKey, result, 30_000);
    return result;
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    const message = err instanceof Error ? err.message : "Failed to reach QMS Testnet RPC.";
    return {
      ok: false,
      chainId: null,
      latencyMs,
      error: message.slice(0, 200),
    };
  }
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  retries = 2,
  baseDelayMs = 350
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        const delay = baseDelayMs * Math.pow(2, attempt);
        await new Promise((res) => setTimeout(res, delay));
      }
    }
  }
  throw lastError;
}
