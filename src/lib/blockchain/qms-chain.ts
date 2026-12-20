import { defineChain } from "viem";

export const QMS_TESTNET_CHAIN_ID = 19480;
export const QMS_TESTNET_HEX_CHAIN_ID = "0x4c18" as const;

export const QMS_OFFICIAL_ENDPOINTS = {
  rpcUrl: "https://rpc.testnet.qms.finance",
  wsUrl: "wss://rpc.testnet.qms.finance",
  explorerUrl: "https://testnet.qmsscan.io",
  explorerApiUrl: "https://testnet.qmsscan.io/api",
  faucetUrl: "https://faucet.testnet.qms.finance",
  docsUrl: "https://docs.qms.finance/",
} as const;

export const getConfiguredRpcUrl = (): string => {
  const envUrl = process.env.NEXT_PUBLIC_QMS_RPC_URL?.trim();
  if (envUrl && (envUrl.startsWith("https://") || envUrl.startsWith("http://localhost"))) {
    return envUrl;
  }
  return QMS_OFFICIAL_ENDPOINTS.rpcUrl;
};

export const getConfiguredExplorerUrl = (): string => {
  const envUrl = process.env.NEXT_PUBLIC_QMS_EXPLORER_URL?.trim();
  if (envUrl && envUrl.startsWith("https://")) {
    return envUrl.replace(/\/$/, "");
  }
  return QMS_OFFICIAL_ENDPOINTS.explorerUrl;
};

export const getConfiguredExplorerApiUrl = (): string => {
  const envUrl = process.env.NEXT_PUBLIC_QMS_EXPLORER_API_URL?.trim();
  if (envUrl && envUrl.startsWith("https://")) {
    return envUrl.replace(/\/$/, "");
  }
  return QMS_OFFICIAL_ENDPOINTS.explorerApiUrl;
};

export const qmsTestnet = defineChain({
  id: QMS_TESTNET_CHAIN_ID,
  name: "QMS Testnet",
  nativeCurrency: {
    name: "QMS",
    symbol: "QMS",
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: [getConfiguredRpcUrl()],
      webSocket: [QMS_OFFICIAL_ENDPOINTS.wsUrl],
    },
    public: {
      http: [QMS_OFFICIAL_ENDPOINTS.rpcUrl],
      webSocket: [QMS_OFFICIAL_ENDPOINTS.wsUrl],
    },
  },
  blockExplorers: {
    default: {
      name: "QMSScan",
      url: getConfiguredExplorerUrl(),
      apiUrl: getConfiguredExplorerApiUrl(),
    },
  },
  testnet: true,
});

export function getExplorerTxUrl(hash: string): string {
  return `${getConfiguredExplorerUrl()}/tx/${hash}`;
}

export function getExplorerBlockUrl(blockNumberOrHash: string | bigint): string {
  return `${getConfiguredExplorerUrl()}/block/${blockNumberOrHash.toString()}`;
}

export function getExplorerAddressUrl(address: string): string {
  return `${getConfiguredExplorerUrl()}/address/${address}`;
}

export const QMS_ADD_CHAIN_PARAMS = {
  chainId: QMS_TESTNET_HEX_CHAIN_ID,
  chainName: "QMS Testnet",
  nativeCurrency: {
    name: "QMS",
    symbol: "QMS",
    decimals: 18,
  },
  rpcUrls: [QMS_OFFICIAL_ENDPOINTS.rpcUrl],
  blockExplorerUrls: [QMS_OFFICIAL_ENDPOINTS.explorerUrl],
};
