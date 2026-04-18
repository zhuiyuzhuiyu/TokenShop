import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseUnits } from "viem";
import { USDT_ADDRESS } from "../config/contracts";
import MockUSDTABI from "../abis/MockUSDT.json";

const MINT_AMOUNT = parseUnits("1000", 6); // 每次领取 1000 USDT

export default function FaucetButton() {
  const { address } = useAccount();

  const { writeContract, data: txHash, isPending, error, reset } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  function handleMint() {
    if (!address) return;
    reset();
    writeContract({
      address: USDT_ADDRESS,
      abi: MockUSDTABI,
      functionName: "mint",
      args: [address, MINT_AMOUNT],
    });
  }

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={handleMint}
        disabled={isPending || isConfirming}
        className="flex items-center gap-1.5 text-xs bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 px-3 py-1.5 rounded-full font-medium transition-colors disabled:opacity-50 disabled:cursor-wait"
      >
        {isPending || isConfirming ? (
          <>
            <span className="w-3 h-3 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            领取中...
          </>
        ) : (
          <>💧 领取 1000 测试 USDT</>
        )}
      </button>

      {isSuccess && (
        <span className="text-xs text-emerald-600 font-medium animate-pulse">
          ✅ 已到账！
        </span>
      )}
      {error && (
        <span className="text-xs text-red-500">领取失败</span>
      )}
    </div>
  );
}
