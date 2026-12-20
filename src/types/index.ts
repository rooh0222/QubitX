export type AddressHex = `0x${string}`;

export interface Contact {
  id: string;
  name: string;
  address: AddressHex;
  note?: string;
  createdAt: number;
  updatedAt: number;
}

export interface ExplorerBlock {
  number: bigint;
  hash: `0x${string}` | null;
  parentHash: `0x${string}` | null;
  timestamp: bigint;
  gasUsed: bigint;
  gasLimit: bigint;
  transactionCount: number;
  miner: AddressHex | null;
  baseFeePerGas: bigint | null;
  size: bigint | null;
  finalityStatus: "finalized" | "unfinalized" | "unknown";
  reward: string | null;
  usefulWorkInfo: string | null;
  source: "rpc" | "qmsscan" | "rpc+qmsscan";
  transactions?: ExplorerTransaction[];
}

export interface ExplorerTransaction {
  hash: `0x${string}`;
  blockNumber: bigint | null;
  blockHash: `0x${string}` | null;
  from: AddressHex;
  to: AddressHex | null;
  value: bigint;
  gas: bigint | null;
  gasUsed: bigint | null;
  gasPrice: bigint | null;
  nonce: number | null;
  timestamp: number | null; // unix seconds
  status: "success" | "failed" | "pending" | "unknown";
  input: string | null;
  method: string | null;
  finalityStatus: "finalized" | "unfinalized" | "unknown";
  source: "rpc" | "qmsscan" | "rpc+qmsscan";
}

export interface NetworkHealth {
  online: boolean;
  verifiedChainId: number | null;
  expectedChainId: number;
  chainIdMatches: boolean;
  blockNumber: bigint | null;
  finalizedBlockNumber: bigint | null;
  latencyMs: number | null;
  gasPrice: bigint | null;
  explorerApiOnline: boolean;
  error: string | null;
  checkedAt: number;
  rpcUrl: string;
}

export interface TransactionPreview {
  id: string;
  from: AddressHex;
  to: AddressHex;
  amountQms: string;
  amountWei: string;
  chainId: number;
  networkName: string;
  estimatedGas: string | null;
  gasPriceGwei: string | null;
  estimatedFeeQms: string | null;
  createdAt: number;
  source: "manual" | "ai";
  status:
    | "preview"
    | "awaiting_wallet"
    | "pending"
    | "confirmed"
    | "finalized"
    | "failed"
    | "cancelled";
  txHash?: `0x${string}`;
  error?: string;
}

export interface AIMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: number;
  mode?: "llm" | "local";
  toolCalls?: Array<{
    name: string;
    status: "ok" | "error" | "pending_approval";
    summary: string;
  }>;
  txPreview?: TransactionPreview;
  circuitSummary?: {
    numQubits: number;
    gateCount: number;
    probabilities: Array<{ label: string; probability: number }>;
  };
}

export interface UserPreferences {
  reducedMotion: boolean;
  highContrast: boolean;
  customRpcUrl: string;
  saveAiHistory: boolean;
  autoRefreshSeconds: number;
}

export interface SavedCircuit {
  id: string;
  name: string;
  numQubits: number;
  gates: QuantumGateOp[];
  updatedAt: number;
}

export type SingleGateType = "X" | "Y" | "Z" | "H" | "S" | "T";
export type GateType = SingleGateType | "CNOT";

export interface QuantumGateOp {
  id: string;
  type: GateType;
  target: number;
  control?: number;
  step: number;
}

export interface Complex {
  re: number;
  im: number;
}
