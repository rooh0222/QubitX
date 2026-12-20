import { createConfig, http } from "wagmi";
import { injected } from "wagmi/connectors";
import { getConfiguredRpcUrl, qmsTestnet } from "./qms-chain";

/**
 * Wagmi configuration strictly scoped to QMS Testnet (Chain ID 19480).
 * Never silently falls back to Ethereum mainnet or any other network.
 */
export const wagmiConfig = createConfig({
  chains: [qmsTestnet],
  ssr: true,
  connectors: [
    injected({
      shimDisconnect: true,
    }),
  ],
  transports: {
    [qmsTestnet.id]: http(getConfiguredRpcUrl(), {
      timeout: 10_000,
      retryCount: 2,
      retryDelay: 500,
    }),
  },
  multiInjectedProviderDiscovery: true,
});
