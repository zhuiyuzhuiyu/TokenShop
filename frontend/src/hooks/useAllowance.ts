import { useReadContracts } from "wagmi";
import type { Address } from "viem";
import { USDT_ADDRESS, TOKEN_SHOP_ADDRESS } from "../config/contracts";
import MockUSDTABI from "../abis/MockUSDT.json";

/**
 * 同时查询用户的 USDT allowance 和 balance，每5秒刷新一次。
 * 使用 useReadContracts 批量请求，减少 RPC 调用次数。
 */
export function useUSDTData(userAddress: Address | undefined) {
  const { data, refetch, isLoading } = useReadContracts({
    contracts: [
      {
        address: USDT_ADDRESS,
        abi: MockUSDTABI,
        functionName: "allowance",
        args: userAddress ? [userAddress, TOKEN_SHOP_ADDRESS] : undefined,
      },
      {
        address: USDT_ADDRESS,
        abi: MockUSDTABI,
        functionName: "balanceOf",
        args: userAddress ? [userAddress] : undefined,
      },
    ],
    query: {
      enabled: !!userAddress,
      refetchInterval: 5_000,
    },
  });

  const allowance = (data?.[0]?.result as bigint | undefined) ?? 0n;
  const balance = (data?.[1]?.result as bigint | undefined) ?? 0n;

  return { allowance, balance, refetch, isLoading };
}
