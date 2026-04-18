import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { sepolia } from "wagmi/chains";
import { defineChain, http } from "viem";

// 本地 Hardhat 网络
export const hardhatLocal = defineChain({
  id: 31337,
  name: "Hardhat Local",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: {
    default: { http: ["http://127.0.0.1:8545"] },
  },
});

export const wagmiConfig = getDefaultConfig({
  appName: "Token Shop - 链上商店",
  projectId: import.meta.env.VITE_WALLETCONNECT_PROJECT_ID,
  chains: [hardhatLocal, sepolia],
  transports: {
    [hardhatLocal.id]: http("http://127.0.0.1:8545"),
    [sepolia.id]: http(),
  },
  ssr: false,
});
