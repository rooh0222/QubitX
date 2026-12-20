import {
  formatGwei,
  formatEther,
  type Address,
  type Hash,
} from "viem";
import type {
  ExplorerBlock,
  ExplorerTransaction,
  NetworkHealth,
} from "@/types";
import {
  QMS_TESTNET_CHAIN_ID,
  getConfiguredExplorerApiUrl,
  getConfiguredRpcUrl,
} from "./qms-chain";
import { getCached, getQmsPublicClient, setCached, verifyRpcChainId } from "./client";

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 8_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${new URL(url).pathname}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function safeBigInt(value: unknown): bigint | null {
  if (typeof value === "bigint") return value;
  if (typeof value === "number" && Number.isFinite(value)) return BigInt(Math.trunc(value));
  if (typeof value === "string" && value.trim() !== "") {
    try {
      return BigInt(value.trim());
    } catch {
      return null;
    }
  }
  return null;
}

export interface ExplorerTxListResult {
  transactions: ExplorerTransaction[];
  available: boolean;
  source: "qmsscan-v2" | "qmsscan-v1" | "unavailable";
  message: string | null;
}

interface BlockscoutV2Tx {
  hash?: string;
  block_number?: number | null;
  block_hash?: string | null;
  from?: { hash?: string };
  to?: { hash?: string } | null;
  value?: string;
  gas_limit?: string;
  gas_used?: string;
  gas_price?: string;
  nonce?: number;
  timestamp?: string;
  status?: string;
  result?: string;
  raw_input?: string;
  method?: string | null;
}

interface BlockscoutV2ListResponse<T> {
  items?: T[];
}

interface BlockscoutV2Block {
  height?: number;
  hash?: string;
  parent_hash?: string;
  timestamp?: string;
  gas_used?: string;
  gas_limit?: string;
  tx_count?: number;
  miner?: { hash?: string };
  base_fee_per_gas?: string | null;
  size?: number;
  rewards?: Array<{ reward?: string; type?: string }>;
}

/**
 * Checks RPC health, chain ID verification, latest block, finalized block (if supported),
 * gas price, and whether the QMSScan API endpoint responds.
 */
export async function fetchNetworkHealth(rpcUrlOverride?: string): Promise<NetworkHealth> {
  const rpcUrl =
    rpcUrlOverride && rpcUrlOverride.trim().length > 0
      ? rpcUrlOverride.trim()
      : getConfiguredRpcUrl();

  const verification = await verifyRpcChainId(rpcUrl);
  const checkedAt = Date.now();

  if (!verification.ok) {
    return {
      online: false,
      verifiedChainId: verification.chainId,
      expectedChainId: QMS_TESTNET_CHAIN_ID,
      chainIdMatches: false,
      blockNumber: null,
      finalizedBlockNumber: null,
      latencyMs: verification.latencyMs,
      gasPrice: null,
      explorerApiOnline: false,
      error: verification.error,
      checkedAt,
      rpcUrl,
    };
  }

  const client = getQmsPublicClient(rpcUrl);
  const [blockRes, gasRes, finalizedRes, explorerRes] = await Promise.allSettled([
    client.getBlockNumber(),
    client.getGasPrice(),
    client.getBlock({ blockTag: "finalized" }),
    fetchJsonWithTimeout<Record<string, unknown>>(
      `${getConfiguredExplorerApiUrl()}/v2/stats`,
      4_500
    ),
  ]);

  const blockNumber = blockRes.status === "fulfilled" ? blockRes.value : null;
  const gasPrice = gasRes.status === "fulfilled" ? gasRes.value : null;
  const finalizedBlockNumber =
    finalizedRes.status === "fulfilled" && finalizedRes.value.number !== null
      ? finalizedRes.value.number
      : null;
  const explorerApiOnline = explorerRes.status === "fulfilled";

  return {
    online: blockNumber !== null,
    verifiedChainId: verification.chainId,
    expectedChainId: QMS_TESTNET_CHAIN_ID,
    chainIdMatches: true,
    blockNumber,
    finalizedBlockNumber,
    latencyMs: verification.latencyMs,
    gasPrice,
    explorerApiOnline,
    error: blockRes.status === "rejected" ? "Failed to read latest block number." : null,
    checkedAt,
    rpcUrl,
  };
}

/**
 * Fetches latest blocks via JSON-RPC and enriches finality status if supported.
 * Never fabricates blocks or QMS-specific finality metadata.
 */
export async function fetchLatestBlocks(
  count = 10,
  rpcUrlOverride?: string
): Promise<{ blocks: ExplorerBlock[]; finalizedHead: bigint | null; error: string | null }> {
  const safeCount = Math.max(1, Math.min(20, count));
  const verification = await verifyRpcChainId(rpcUrlOverride);
  if (!verification.ok) {
    return { blocks: [], finalizedHead: null, error: verification.error };
  }

  const cacheKey = `latestBlocks:${rpcUrlOverride ?? "default"}:${safeCount}`;
  const cached = getCached<{ blocks: ExplorerBlock[]; finalizedHead: bigint | null; error: string | null }>(
    cacheKey
  );
  if (cached) return cached;

  try {
    const client = getQmsPublicClient(rpcUrlOverride);
    const [latestNumber, finalizedRes] = await Promise.all([
      client.getBlockNumber(),
      client.getBlock({ blockTag: "finalized" }).catch(() => null),
    ]);

    const finalizedHead = finalizedRes?.number ?? null;

    const numbers: bigint[] = [];
    for (let i = 0; i < safeCount; i++) {
      const n = latestNumber - BigInt(i);
      if (n >= 0n) numbers.push(n);
    }

    const rawBlocks = await Promise.all(
      numbers.map((n) => client.getBlock({ blockNumber: n, includeTransactions: false }))
    );

    const blocks: ExplorerBlock[] = rawBlocks.map((b) => {
      const num = b.number ?? 0n;
      let finalityStatus: ExplorerBlock["finalityStatus"] = "unknown";
      if (finalizedHead !== null) {
        finalityStatus = num <= finalizedHead ? "finalized" : "unfinalized";
      }
      return {
        number: num,
        hash: b.hash,
        parentHash: b.parentHash,
        timestamp: b.timestamp,
        gasUsed: b.gasUsed,
        gasLimit: b.gasLimit,
        transactionCount: b.transactions.length,
        miner: b.miner ?? null,
        baseFeePerGas: b.baseFeePerGas ?? null,
        size: b.size ?? null,
        finalityStatus,
        reward: null,
        usefulWorkInfo: null,
        source: "rpc",
      };
    });

    const result = { blocks, finalizedHead, error: null };
    setCached(cacheKey, result, 8_000);
    return result;
  } catch (err) {
    return {
      blocks: [],
      finalizedHead: null,
      error: err instanceof Error ? err.message : "Failed to fetch latest blocks.",
    };
  }
}

export async function fetchBlockDetail(
  blockId: string,
  rpcUrlOverride?: string
): Promise<{ block: ExplorerBlock | null; error: string | null }> {
  const verification = await verifyRpcChainId(rpcUrlOverride);
  if (!verification.ok) {
    return { block: null, error: verification.error };
  }

  try {
    const client = getQmsPublicClient(rpcUrlOverride);
    const isHash = /^0x[a-fA-F0-9]{64}$/.test(blockId);
    const isFinalizedTag = blockId === "finalized";
    const isLatestTag = blockId === "latest";

    const [rawBlock, finalizedRes] = await Promise.all([
      isHash
        ? client.getBlock({ blockHash: blockId as Hash, includeTransactions: true })
        : isFinalizedTag
          ? client.getBlock({ blockTag: "finalized", includeTransactions: true })
          : isLatestTag
            ? client.getBlock({ blockTag: "latest", includeTransactions: true })
            : client.getBlock({ blockNumber: BigInt(blockId), includeTransactions: true }),
      client.getBlock({ blockTag: "finalized" }).catch(() => null),
    ]);

    const finalizedHead = finalizedRes?.number ?? null;
    const blockNum = rawBlock.number ?? 0n;
    let finalityStatus: ExplorerBlock["finalityStatus"] = "unknown";
    if (finalizedHead !== null) {
      finalityStatus = blockNum <= finalizedHead ? "finalized" : "unfinalized";
    }

    // Attempt optional QMSScan v2 enrichment for reward metadata
    let reward: string | null = null;
    let source: ExplorerBlock["source"] = "rpc";
    try {
      const apiBlock = await fetchJsonWithTimeout<BlockscoutV2Block>(
        `${getConfiguredExplorerApiUrl()}/v2/blocks/${blockNum.toString()}`,
        4_500
      );
      if (apiBlock.rewards && apiBlock.rewards.length > 0 && apiBlock.rewards[0].reward) {
        const rewardWei = safeBigInt(apiBlock.rewards[0].reward);
        if (rewardWei !== null) {
          reward = `${formatEther(rewardWei)} QMS`;
          source = "rpc+qmsscan";
        }
      }
    } catch {
      // Optional enrichment unavailable; keep honest null
    }

    const txs: ExplorerTransaction[] = [];
    for (const item of rawBlock.transactions) {
      if (typeof item === "string") continue;
      txs.push({
        hash: item.hash,
        blockNumber: item.blockNumber,
        blockHash: item.blockHash,
        from: item.from,
        to: item.to ?? null,
        value: item.value,
        gas: item.gas,
        gasUsed: null,
        gasPrice: item.gasPrice ?? null,
        nonce: item.nonce,
        timestamp: Number(rawBlock.timestamp),
        status: "unknown",
        input: item.input,
        method: null,
        finalityStatus,
        source: "rpc",
      });
    }

    return {
      block: {
        number: blockNum,
        hash: rawBlock.hash,
        parentHash: rawBlock.parentHash,
        timestamp: rawBlock.timestamp,
        gasUsed: rawBlock.gasUsed,
        gasLimit: rawBlock.gasLimit,
        transactionCount: rawBlock.transactions.length,
        miner: rawBlock.miner ?? null,
        baseFeePerGas: rawBlock.baseFeePerGas ?? null,
        size: rawBlock.size ?? null,
        finalityStatus,
        reward,
        usefulWorkInfo: null,
        source,
        transactions: txs,
      },
      error: null,
    };
  } catch (err) {
    return {
      block: null,
      error: err instanceof Error ? err.message : "Block could not be retrieved.",
    };
  }
}

export async function fetchTransactionDetail(
  txHash: string,
  rpcUrlOverride?: string
): Promise<{ tx: ExplorerTransaction | null; error: string | null }> {
  if (!/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
    return { tx: null, error: "Invalid transaction hash format." };
  }

  const verification = await verifyRpcChainId(rpcUrlOverride);
  if (!verification.ok) {
    return { tx: null, error: verification.error };
  }

  try {
    const client = getQmsPublicClient(rpcUrlOverride);
    const [tx, receiptRes, finalizedRes] = await Promise.all([
      client.getTransaction({ hash: txHash as Hash }),
      client.getTransactionReceipt({ hash: txHash as Hash }).catch(() => null),
      client.getBlock({ blockTag: "finalized" }).catch(() => null),
    ]);

    let timestamp: number | null = null;
    if (tx.blockNumber !== null) {
      try {
        const blk = await client.getBlock({ blockNumber: tx.blockNumber });
        timestamp = Number(blk.timestamp);
      } catch {
        timestamp = null;
      }
    }

    let status: ExplorerTransaction["status"] = "pending";
    if (receiptRes) {
      status = receiptRes.status === "success" ? "success" : "failed";
    } else if (tx.blockNumber !== null) {
      status = "unknown";
    }

    let finalityStatus: ExplorerTransaction["finalityStatus"] = "unknown";
    const finalizedHead = finalizedRes?.number ?? null;
    if (tx.blockNumber !== null && finalizedHead !== null) {
      finalityStatus = tx.blockNumber <= finalizedHead ? "finalized" : "unfinalized";
    }

    return {
      tx: {
        hash: tx.hash,
        blockNumber: tx.blockNumber,
        blockHash: tx.blockHash,
        from: tx.from,
        to: tx.to ?? null,
        value: tx.value,
        gas: tx.gas,
        gasUsed: receiptRes?.gasUsed ?? null,
        gasPrice: receiptRes?.effectiveGasPrice ?? tx.gasPrice ?? null,
        nonce: tx.nonce,
        timestamp,
        status,
        input: tx.input,
        method: tx.input && tx.input !== "0x" ? tx.input.slice(0, 10) : "Native Transfer",
        finalityStatus,
        source: "rpc",
      },
      error: null,
    };
  } catch (err) {
    return {
      tx: null,
      error: err instanceof Error ? err.message : "Transaction not found on QMS Testnet.",
    };
  }
}

/**
 * Fetches address transactions from QMSScan (Blockscout-compatible API).
 * Returns available: false honestly when the explorer API cannot be reached.
 * Never fabricates historical transactions.
 */
export async function fetchAddressTransactions(
  address: Address
): Promise<ExplorerTxListResult> {
  const apiBase = getConfiguredExplorerApiUrl();
  const cacheKey = `addrTxs:${address.toLowerCase()}`;
  const cached = getCached<ExplorerTxListResult>(cacheKey);
  if (cached) return cached;

  // Attempt Blockscout v2 first
  try {
    const data = await fetchJsonWithTimeout<BlockscoutV2ListResponse<BlockscoutV2Tx>>(
      `${apiBase}/v2/addresses/${address}/transactions`,
      7_000
    );
    const items = Array.isArray(data.items) ? data.items : [];
    const transactions: ExplorerTransaction[] = items
      .filter((t): t is BlockscoutV2Tx & { hash: string; from: { hash: string } } =>
        Boolean(t.hash && t.from?.hash)
      )
      .map((t) => {
        const status: ExplorerTransaction["status"] =
          t.status === "ok" || t.result === "success"
            ? "success"
            : t.status === "error" || t.result === "error"
              ? "failed"
              : t.block_number
                ? "unknown"
                : "pending";
        const ts = t.timestamp ? Math.floor(new Date(t.timestamp).getTime() / 1000) : null;
        return {
          hash: t.hash as Hash,
          blockNumber: safeBigInt(t.block_number),
          blockHash: (t.block_hash as Hash) ?? null,
          from: t.from.hash as Address,
          to: (t.to?.hash as Address) ?? null,
          value: safeBigInt(t.value) ?? 0n,
          gas: safeBigInt(t.gas_limit),
          gasUsed: safeBigInt(t.gas_used),
          gasPrice: safeBigInt(t.gas_price),
          nonce: typeof t.nonce === "number" ? t.nonce : null,
          timestamp: ts && Number.isFinite(ts) ? ts : null,
          status,
          input: t.raw_input ?? null,
          method: t.method ?? (t.raw_input === "0x" ? "Native Transfer" : null),
          finalityStatus: "unknown",
          source: "qmsscan",
        };
      });

    const result: ExplorerTxListResult = {
      transactions,
      available: true,
      source: "qmsscan-v2",
      message: null,
    };
    setCached(cacheKey, result, 15_000);
    return result;
  } catch {
    // Fallback to Blockscout v1 Etherscan-compatible endpoint
    try {
      interface V1Resp {
        status?: string;
        message?: string;
        result?: Array<{
          hash?: string;
          blockNumber?: string;
          blockHash?: string;
          from?: string;
          to?: string;
          value?: string;
          gas?: string;
          gasUsed?: string;
          gasPrice?: string;
          nonce?: string;
          timeStamp?: string;
          isError?: string;
          input?: string;
        }>;
      }
      const data = await fetchJsonWithTimeout<V1Resp>(
        `${apiBase}?module=account&action=txlist&address=${address}&sort=desc&page=1&offset=25`,
        7_000
      );
      if (Array.isArray(data.result)) {
        const transactions: ExplorerTransaction[] = data.result
          .filter((t) => t.hash && t.from)
          .map((t) => ({
            hash: t.hash as Hash,
            blockNumber: safeBigInt(t.blockNumber),
            blockHash: (t.blockHash as Hash) ?? null,
            from: t.from as Address,
            to: t.to ? (t.to as Address) : null,
            value: safeBigInt(t.value) ?? 0n,
            gas: safeBigInt(t.gas),
            gasUsed: safeBigInt(t.gasUsed),
            gasPrice: safeBigInt(t.gasPrice),
            nonce: t.nonce ? Number(t.nonce) : null,
            timestamp: t.timeStamp ? Number(t.timeStamp) : null,
            status: t.isError === "1" ? "failed" : t.isError === "0" ? "success" : "unknown",
            input: t.input ?? null,
            method: t.input && t.input !== "0x" ? t.input.slice(0, 10) : "Native Transfer",
            finalityStatus: "unknown",
            source: "qmsscan",
          }));

        const result: ExplorerTxListResult = {
          transactions,
          available: true,
          source: "qmsscan-v1",
          message: null,
        };
        setCached(cacheKey, result, 15_000);
        return result;
      }
      if (data.status === "0" && typeof data.message === "string" && data.message.toLowerCase().includes("no transactions")) {
        return {
          transactions: [],
          available: true,
          source: "qmsscan-v1",
          message: null,
        };
      }
      throw new Error("Unexpected QMSScan response format.");
    } catch (err) {
      return {
        transactions: [],
        available: false,
        source: "unavailable",
        message:
          err instanceof Error
            ? `QMSScan explorer API is currently unavailable (${err.message}). View history directly on QMSScan.`
            : "QMSScan explorer API is currently unavailable.",
      };
    }
  }
}

export async function estimateNativeTransferGas(
  from: Address,
  to: Address,
  valueWei: bigint,
  rpcUrlOverride?: string
): Promise<{
  gasLimit: bigint;
  gasPrice: bigint;
  estimatedFeeWei: bigint;
  gasPriceGwei: string;
  estimatedFeeQms: string;
}> {
  const verification = await verifyRpcChainId(rpcUrlOverride);
  if (!verification.ok) {
    throw new Error(verification.error ?? "Failed to verify QMS Testnet chain ID.");
  }
  const client = getQmsPublicClient(rpcUrlOverride);
  const [gasLimit, gasPrice] = await Promise.all([
    client.estimateGas({ account: from, to, value: valueWei }),
    client.getGasPrice(),
  ]);
  const estimatedFeeWei = gasLimit * gasPrice;
  return {
    gasLimit,
    gasPrice,
    estimatedFeeWei,
    gasPriceGwei: formatGwei(gasPrice),
    estimatedFeeQms: formatEther(estimatedFeeWei),
  };
}

export interface WalletTokenBalance {
  address: Address;
  name: string;
  symbol: string;
  decimals: number;
  valueRaw: string;
  formatted: string;
  type: string;
}

export interface WalletNftItem {
  tokenAddress: Address;
  collectionName: string;
  symbol: string;
  tokenId: string;
  imageUrl: string | null;
  name: string | null;
}

export interface NftCollectionSummary {
  address: Address;
  name: string;
  symbol: string;
  holdersCount: string | null;
  totalSupply: string | null;
}

export async function fetchAddressTokenBalances(
  address: Address
): Promise<{ tokens: WalletTokenBalance[]; available: boolean }> {
  const apiBase = getConfiguredExplorerApiUrl();
  try {
    interface TokenResp {
      items?: Array<{
        value?: string;
        token?: {
          address_hash?: string;
          name?: string;
          symbol?: string;
          decimals?: string;
          type?: string;
        };
      }>;
    }
    const data = await fetchJsonWithTimeout<TokenResp>(
      `${apiBase}/v2/addresses/${address}/tokens?type=ERC-20`,
      7_000
    );
    const items = Array.isArray(data.items) ? data.items : [];
    const tokens: WalletTokenBalance[] = [];
    for (const item of items) {
      const t = item.token;
      if (!t?.address_hash || !t.symbol || !item.value) continue;
      const decimals = Number(t.decimals ?? "18");
      const safeDec = Number.isFinite(decimals) && decimals >= 0 && decimals <= 36 ? decimals : 18;
      const raw = safeBigInt(item.value) ?? 0n;
      const whole = raw / 10n ** BigInt(safeDec);
      const frac = raw % 10n ** BigInt(safeDec);
      const fracStr =
        safeDec > 0
          ? frac.toString().padStart(safeDec, "0").slice(0, 6).replace(/0+$/, "")
          : "";
      tokens.push({
        address: t.address_hash as Address,
        name: t.name ?? t.symbol,
        symbol: t.symbol,
        decimals: safeDec,
        valueRaw: item.value,
        formatted: fracStr ? `${whole.toLocaleString("en-US")}.${fracStr}` : whole.toLocaleString("en-US"),
        type: t.type ?? "ERC-20",
      });
    }
    return { tokens, available: true };
  } catch {
    return { tokens: [], available: false };
  }
}

export async function fetchAddressNfts(
  address: Address
): Promise<{ nfts: WalletNftItem[]; available: boolean }> {
  const apiBase = getConfiguredExplorerApiUrl();
  try {
    interface NftResp {
      items?: Array<{
        id?: string;
        image_url?: string | null;
        metadata?: { name?: string; image?: string } | null;
        token?: {
          address_hash?: string;
          name?: string;
          symbol?: string;
        };
      }>;
    }
    const data = await fetchJsonWithTimeout<NftResp>(
      `${apiBase}/v2/addresses/${address}/nft?type=ERC-721`,
      7_000
    );
    const items = Array.isArray(data.items) ? data.items : [];
    const nfts: WalletNftItem[] = items
      .filter((n) => n.token?.address_hash && n.id !== undefined)
      .map((n) => ({
        tokenAddress: n.token!.address_hash as Address,
        collectionName: n.token!.name ?? "Unknown Collection",
        symbol: n.token!.symbol ?? "NFT",
        tokenId: String(n.id),
        imageUrl: n.image_url ?? n.metadata?.image ?? null,
        name: n.metadata?.name ?? null,
      }));
    return { nfts, available: true };
  } catch {
    return { nfts: [], available: false };
  }
}

export async function fetchTopNftCollections(): Promise<{
  collections: NftCollectionSummary[];
  available: boolean;
}> {
  const apiBase = getConfiguredExplorerApiUrl();
  try {
    interface CollResp {
      items?: Array<{
        address_hash?: string;
        name?: string;
        symbol?: string;
        holders_count?: string | null;
        total_supply?: string | null;
      }>;
    }
    const data = await fetchJsonWithTimeout<CollResp>(
      `${apiBase}/v2/tokens?type=ERC-721`,
      7_000
    );
    const items = Array.isArray(data.items) ? data.items : [];
    return {
      collections: items
        .filter((c) => c.address_hash && c.name)
        .slice(0, 12)
        .map((c) => ({
          address: c.address_hash as Address,
          name: c.name!,
          symbol: c.symbol ?? "NFT",
          holdersCount: c.holders_count ?? null,
          totalSupply: c.total_supply ?? null,
        })),
      available: true,
    };
  } catch {
    return { collections: [], available: false };
  }
}
