import { useReadContract } from "wagmi";
import type { Address } from "viem";
import { TOKEN_SHOP_ADDRESS } from "../config/contracts";
import TokenShopABI from "../abis/TokenShop.json";

export function useMyPurchases(address: Address | undefined) {
  return useReadContract({
    address: TOKEN_SHOP_ADDRESS,
    abi: TokenShopABI,
    functionName: "getPurchasedProducts",
    args: address ? [address] : undefined,
    query: {
      enabled: !!address,
      refetchInterval: 8_000,
    },
  });
}
