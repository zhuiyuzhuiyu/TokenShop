import { useWatchAsset } from "wagmi";
import { USDT_ADDRESS, USDT_DECIMALS } from "../config/contracts";

export default function ImportTokenButton() {
  const { watchAsset, isPending, isSuccess } = useWatchAsset();

  function handleImport() {
    watchAsset({
      type: "ERC20",
      options: {
        address: USDT_ADDRESS,
        symbol: "USDT",
        decimals: USDT_DECIMALS,
      },
    });
  }

  return (
    <button
      onClick={handleImport}
      disabled={isPending}
      title={`导入 USDT 代币到钱包\n合约地址：${USDT_ADDRESS}`}
      className="flex items-center gap-1.5 text-xs bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 px-3 py-1.5 rounded-full font-medium transition-colors disabled:opacity-50 disabled:cursor-wait"
    >
      {isPending ? (
        <>
          <span className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          等待确认...
        </>
      ) : isSuccess ? (
        <>✅ 已导入</>
      ) : (
        <>＋ 导入 USDT</>
      )}
    </button>
  );
}
