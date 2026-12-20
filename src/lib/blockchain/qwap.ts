import { formatUnits, parseUnits, type Address } from "viem";
import { getQmsPublicClient, verifyRpcChainId } from "./client";

/**
 * Verified live on-chain QMS Testnet (Chain ID 19480) QWAP DEX contracts.
 * Verified directly via QMSScan API v2 (/api/v2/smart-contracts/{address})
 * and live RPC eth_call checks.
 */
export const QWAP_CONTRACTS = {
  router: "0x59Ca63b6C1e0B42377edB27d93AA9c1a211f1cb1" as Address,
  factory: "0x2654735749d263ae355565a448d75c7d4184646b" as Address,
  wqms: "0x9AA510295aC664A3d5A3182a3eFe959DE2B12c34" as Address,
} as const;

export interface SwapToken {
  symbol: string;
  name: string;
  address: Address | "NATIVE";
  decimals: number;
  isNative?: boolean;
  verified: boolean;
  accent: string;
}

export const QMS_SWAP_TOKENS: SwapToken[] = [
  {
    symbol: "QMS",
    name: "QMS (Native)",
    address: "NATIVE",
    decimals: 18,
    isNative: true,
    verified: true,
    accent: "#00D4AA",
  },
  {
    symbol: "WQMS",
    name: "Wrapped QMS",
    address: "0x9AA510295aC664A3d5A3182a3eFe959DE2B12c34",
    decimals: 18,
    verified: true,
    accent: "#14B8A6",
  },
  {
    symbol: "USDC",
    name: "USD Coin",
    address: "0xDd4D61DF875cc613E1372c78827a5F4C2741bf11",
    decimals: 6,
    verified: true,
    accent: "#38BDF8",
  },
  {
    symbol: "USDT",
    name: "Tether USD",
    address: "0x5D1386fC130143F92511bC2D18124D3E414ed429",
    decimals: 6,
    verified: true,
    accent: "#10B981",
  },
  {
    symbol: "WETH",
    name: "Wrapped Ether",
    address: "0x43D7c8434A5290a32C8725224870ad6f85132a31",
    decimals: 18,
    verified: true,
    accent: "#6366F1",
  },
  {
    symbol: "WBTC",
    name: "Wrapped Bitcoin",
    address: "0x5eBfE302200a5b22E182a5C0D10444Fe44b2A678",
    decimals: 8,
    verified: true,
    accent: "#F59E0B",
  },
];

export const QWAP_ROUTER_ABI = [
  {
    name: "WQMS",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "address" }],
  },
  {
    name: "factory",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "address" }],
  },
  {
    name: "getAmountsOut",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "amountIn", type: "uint256" },
      { name: "path", type: "address[]" },
    ],
    outputs: [{ name: "amounts", type: "uint256[]" }],
  },
  {
    name: "swapExactETHForTokens",
    type: "function",
    stateMutability: "payable",
    inputs: [
      { name: "amountOutMin", type: "uint256" },
      { name: "path", type: "address[]" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    outputs: [{ name: "amounts", type: "uint256[]" }],
  },
  {
    name: "swapExactTokensForETH",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "amountIn", type: "uint256" },
      { name: "amountOutMin", type: "uint256" },
      { name: "path", type: "address[]" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    outputs: [{ name: "amounts", type: "uint256[]" }],
  },
  {
    name: "swapExactTokensForTokens",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "amountIn", type: "uint256" },
      { name: "amountOutMin", type: "uint256" },
      { name: "path", type: "address[]" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    outputs: [{ name: "amounts", type: "uint256[]" }],
  },
] as const;

export const QWAP_FACTORY_ABI = [
  {
    name: "getPair",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "tokenA", type: "address" },
      { name: "tokenB", type: "address" },
    ],
    outputs: [{ name: "pair", type: "address" }],
  },
] as const;

export const ERC20_ABI = [
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "owner", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "allowance",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ type: "uint256" }],
  },
  {
    name: "approve",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "value", type: "uint256" },
    ],
    outputs: [{ type: "bool" }],
  },
  {
    name: "decimals",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint8" }],
  },
] as const;

export const WQMS_ABI = [
  ...ERC20_ABI,
  {
    name: "deposit",
    type: "function",
    stateMutability: "payable",
    inputs: [],
    outputs: [],
  },
  {
    name: "withdraw",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "wad", type: "uint256" }],
    outputs: [],
  },
] as const;

export const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000" as Address;

export function resolveSwapAddress(token: SwapToken): Address {
  return token.address === "NATIVE" ? QWAP_CONTRACTS.wqms : token.address;
}

export function isWrapPair(tokenIn: SwapToken, tokenOut: SwapToken): "wrap" | "unwrap" | null {
  if (tokenIn.isNative && tokenOut.address === QWAP_CONTRACTS.wqms) return "wrap";
  if (tokenIn.address === QWAP_CONTRACTS.wqms && tokenOut.isNative) return "unwrap";
  return null;
}

export function calculateMinReceived(amountOut: bigint, slippagePercent: number): bigint {
  const safeSlippage = Math.max(0.05, Math.min(20, slippagePercent));
  const bps = BigInt(Math.round(safeSlippage * 100)); // 0.5% -> 50 bps
  return (amountOut * (10000n - bps)) / 10000n;
}

export interface QwapQuoteResult {
  kind: "swap" | "wrap" | "unwrap";
  path: Address[];
  pathSymbols: string[];
  amountInWei: bigint;
  amountOutWei: bigint;
  amountOutFormatted: string;
  rateFormatted: string;
  pairAddress: Address | null;
}

export async function fetchQwapQuote(
  tokenIn: SwapToken,
  tokenOut: SwapToken,
  amountInRaw: string,
  rpcUrlOverride?: string
): Promise<QwapQuoteResult> {
  if (tokenIn.symbol === tokenOut.symbol) {
    throw new Error("Select two different tokens.");
  }
  const amountInWei = parseUnits(amountInRaw, tokenIn.decimals);
  if (amountInWei <= 0n) {
    throw new Error("Enter an amount greater than zero.");
  }

  const verification = await verifyRpcChainId(rpcUrlOverride);
  if (!verification.ok) {
    throw new Error(verification.error ?? "Failed to verify QMS Testnet chain ID.");
  }

  // Seamless 1:1 native QMS <-> WQMS wrap/unwrap
  const wrapKind = isWrapPair(tokenIn, tokenOut);
  if (wrapKind) {
    return {
      kind: wrapKind,
      path: [QWAP_CONTRACTS.wqms],
      pathSymbols: [tokenIn.symbol, tokenOut.symbol],
      amountInWei,
      amountOutWei: amountInWei,
      amountOutFormatted: formatUnits(amountInWei, tokenOut.decimals),
      rateFormatted: `1 ${tokenIn.symbol} = 1 ${tokenOut.symbol}`,
      pairAddress: QWAP_CONTRACTS.wqms,
    };
  }

  const client = getQmsPublicClient(rpcUrlOverride);
  const addrIn = resolveSwapAddress(tokenIn);
  const addrOut = resolveSwapAddress(tokenOut);

  // Check if direct pair exists in QwapFactory
  const directPair = (await client.readContract({
    address: QWAP_CONTRACTS.factory,
    abi: QWAP_FACTORY_ABI,
    functionName: "getPair",
    args: [addrIn, addrOut],
  })) as Address;

  const canUseDirect = directPair && directPair.toLowerCase() !== ZERO_ADDRESS.toLowerCase();
  const useMultiHop =
    !canUseDirect &&
    addrIn.toLowerCase() !== QWAP_CONTRACTS.wqms.toLowerCase() &&
    addrOut.toLowerCase() !== QWAP_CONTRACTS.wqms.toLowerCase();

  const path: Address[] = useMultiHop
    ? [addrIn, QWAP_CONTRACTS.wqms, addrOut]
    : [addrIn, addrOut];
  const pathSymbols: string[] = useMultiHop
    ? [tokenIn.symbol, "WQMS", tokenOut.symbol]
    : [tokenIn.symbol, tokenOut.symbol];

  const amounts = (await client.readContract({
    address: QWAP_CONTRACTS.router,
    abi: QWAP_ROUTER_ABI,
    functionName: "getAmountsOut",
    args: [amountInWei, path],
  })) as readonly bigint[];

  const amountOutWei = amounts[amounts.length - 1];
  const amountOutFormatted = formatUnits(amountOutWei, tokenOut.decimals);
  const numIn = Number(amountInRaw);
  const numOut = Number(amountOutFormatted);
  const rate = numIn > 0 ? numOut / numIn : 0;

  return {
    kind: "swap",
    path,
    pathSymbols,
    amountInWei,
    amountOutWei,
    amountOutFormatted,
    rateFormatted:
      rate > 0
        ? `1 ${tokenIn.symbol} ≈ ${rate < 0.001 ? rate.toFixed(8) : rate.toFixed(6)} ${tokenOut.symbol}`
        : "—",
    pairAddress: canUseDirect ? directPair : null,
  };
}

export async function fetchTokenBalance(
  token: SwapToken,
  owner: Address,
  rpcUrlOverride?: string
): Promise<bigint> {
  const client = getQmsPublicClient(rpcUrlOverride);
  if (token.isNative || token.address === "NATIVE") {
    return client.getBalance({ address: owner });
  }
  return (await client.readContract({
    address: token.address,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [owner],
  })) as bigint;
}

export async function fetchTokenAllowance(
  tokenAddress: Address,
  owner: Address,
  spender: Address = QWAP_CONTRACTS.router,
  rpcUrlOverride?: string
): Promise<bigint> {
  const client = getQmsPublicClient(rpcUrlOverride);
  return (await client.readContract({
    address: tokenAddress,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: [owner, spender],
  })) as bigint;
}
