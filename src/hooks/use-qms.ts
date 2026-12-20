"use client";

import { useEffect, useState } from "react";
import {
  useAccount,
  useBalance,
  useChainId,
  useSwitchChain,
  useConnect,
  useDisconnect,
} from "wagmi";
import { useQuery } from "@tanstack/react-query";
import {
  QMS_ADD_CHAIN_PARAMS,
  QMS_TESTNET_CHAIN_ID,
} from "@/lib/blockchain/qms-chain";
import { fetchNetworkHealth } from "@/lib/blockchain/explorer";
import { useAppStore } from "@/stores/app-store";

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      isMetaMask?: boolean;
      isRabby?: boolean;
    };
  }
}

export function useQmsWallet() {
  const account = useAccount();
  const chainId = useChainId();
  const { connectors, connectAsync, isPending: isConnecting, error: connectError } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChainAsync, isPending: isSwitching } = useSwitchChain();
  const customRpcUrl = useAppStore((s) => s.preferences.customRpcUrl);

  const isConnected = account.isConnected && Boolean(account.address);
  const activeChainId = account.chainId ?? chainId;
  const isWrongNetwork = isConnected && activeChainId !== QMS_TESTNET_CHAIN_ID;

  const balanceQuery = useBalance({
    address: account.address,
    chainId: QMS_TESTNET_CHAIN_ID,
    query: {
      enabled: Boolean(account.address),
      refetchInterval: 20_000,
    },
  });

  const [addingNetwork, setAddingNetwork] = useState(false);
  const [networkActionError, setNetworkActionError] = useState<string | null>(null);

  const addQmsNetwork = async () => {
    setNetworkActionError(null);
    if (typeof window === "undefined" || !window.ethereum) {
      setNetworkActionError("No injected EVM wallet detected (MetaMask or Rabby required).");
      return { ok: false };
    }
    setAddingNetwork(true);
    try {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [QMS_ADD_CHAIN_PARAMS],
      });
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Wallet rejected adding QMS Testnet.";
      setNetworkActionError(msg.slice(0, 180));
      return { ok: false, error: msg };
    } finally {
      setAddingNetwork(false);
    }
  };

  const switchToQms = async () => {
    setNetworkActionError(null);
    try {
      await switchChainAsync({ chainId: QMS_TESTNET_CHAIN_ID });
      return { ok: true };
    } catch (err) {
      const code = (err as { code?: number })?.code;
      // 4902 = unrecognized chain, automatically offer add
      if (code === 4902) {
        return addQmsNetwork();
      }
      const msg = err instanceof Error ? err.message : "Failed to switch to QMS Testnet.";
      setNetworkActionError(msg.slice(0, 180));
      return { ok: false, error: msg };
    }
  };

  const [walletMounted, setWalletMounted] = useState(false);
  useEffect(() => setWalletMounted(true), []);

  return {
    mounted: walletMounted,
    address: account.address,
    connectorName: account.connector?.name ?? null,
    isConnected,
    activeChainId,
    isWrongNetwork,
    balanceWei: balanceQuery.data?.value ?? null,
    balanceLoading: balanceQuery.isLoading || balanceQuery.isFetching,
    balanceError: balanceQuery.isError ? "Unable to fetch QMS balance." : null,
    balanceUpdatedAt: balanceQuery.dataUpdatedAt || null,
    refetchBalance: balanceQuery.refetch,
    connectors,
    connectAsync,
    isConnecting,
    connectError,
    disconnect,
    switchToQms,
    addQmsNetwork,
    isSwitching: isSwitching || addingNetwork,
    networkActionError,
    customRpcUrl,
  };
}

export function useQmsNetworkHealth() {
  const customRpcUrl = useAppStore((s) => s.preferences.customRpcUrl);
  const autoRefreshSeconds = useAppStore((s) => s.preferences.autoRefreshSeconds);

  return useQuery({
    queryKey: ["qms-network-health", customRpcUrl],
    queryFn: () => fetchNetworkHealth(customRpcUrl || undefined),
    refetchInterval: Math.max(10, autoRefreshSeconds) * 1000,
    staleTime: 8_000,
  });
}
