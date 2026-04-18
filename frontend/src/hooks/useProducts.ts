import { useReadContract } from "wagmi";
import { TOKEN_SHOP_ADDRESS } from "../config/contracts";
import TokenShopABI from "../abis/TokenShop.json";

export type Product = {
  id: bigint;
  name: string;
  price: bigint;
  imageURI: string;
  active: boolean;
};

export function useProducts() {
  return useReadContract({
    address: TOKEN_SHOP_ADDRESS,
    abi: TokenShopABI,
    functionName: "getProducts",
    query: {
      refetchInterval: 10_000, // 每10秒轮询一次，感知 owner 新增商品
    },
  });
}
