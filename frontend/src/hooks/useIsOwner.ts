import { useAccount, useReadContract } from "wagmi";
import { TOKEN_SHOP_ADDRESS } from "../config/contracts";
import TokenShopABI from "../abis/TokenShop.json";

export function useIsOwner() {
  const { address } = useAccount();

  const { data: owner } = useReadContract({
    address: TOKEN_SHOP_ADDRESS,
    abi: TokenShopABI,
    functionName: "owner",
    query: { enabled: !!address },
  });

  const isOwner =
    !!address &&
    !!owner &&
    (owner as string).toLowerCase() === address.toLowerCase();

  return { isOwner, owner: owner as string | undefined };
}
