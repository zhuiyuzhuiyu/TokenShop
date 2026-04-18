import { useAccount } from "wagmi";
import { formatUnits } from "viem";
import { type Product } from "../hooks/useProducts";
import { useBuyProduct } from "../hooks/useBuyProduct";
import { useUSDTData } from "../hooks/useAllowance";
import { USDT_DECIMALS } from "../config/contracts";

interface Props {
  product: Product;
}

export default function ProductCard({ product }: Props) {
  const { address } = useAccount();
  const { balance } = useUSDTData(address);

  const { needsApproval, insufficientBalance, flowState, errorMsg, isLoading, handleClick } =
    useBuyProduct(product.id, product.price);

  const priceDisplay = formatUnits(product.price, USDT_DECIMALS);

  // 按钮文本（中文展示）
  const buttonLabel = (): string => {
    if (insufficientBalance) return "USDT 余额不足";
    switch (flowState) {
      case "approving":
        return "等待钱包确认授权...";
      case "approve-confirming":
        return "正在确认授权（1/2）...";
      case "buying":
        return "等待钱包确认购买...";
      case "buy-confirming":
        return "正在确认购买（2/2）...";
      case "done":
        return "购买成功 ✓";
      case "error":
        return "交易失败，点击重试";
      default:
        return needsApproval ? "授权 USDT" : "立即购买";
    }
  };

  const buttonDisabled =
    insufficientBalance || isLoading || flowState === "done";

  const buttonClass = (): string => {
    const base =
      "mt-4 w-full py-2.5 px-4 rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2";
    if (insufficientBalance)
      return `${base} bg-gray-200 text-gray-400 cursor-not-allowed`;
    if (flowState === "done")
      return `${base} bg-green-500 text-white cursor-default`;
    if (flowState === "error")
      return `${base} bg-red-500 hover:bg-red-600 text-white cursor-pointer`;
    if (isLoading)
      return `${base} bg-blue-400 text-white cursor-wait opacity-80`;
    if (needsApproval)
      return `${base} bg-yellow-500 hover:bg-yellow-600 text-white cursor-pointer`;
    return `${base} bg-blue-600 hover:bg-blue-700 text-white cursor-pointer`;
  };

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
      <div className="relative">
        <img
          src={product.imageURI}
          alt={product.name}
          className="w-full h-48 object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              "https://placehold.co/400x300/e2e8f0/94a3b8?text=商品图片";
          }}
        />
      </div>
      <div className="p-4">
        <h3 className="text-lg font-semibold text-gray-800 truncate">
          {product.name}
        </h3>
        <p className="text-blue-600 font-bold text-xl mt-1">
          {priceDisplay} USDT
        </p>

        {/* 用户 USDT 余额展示 */}
        {address && (
          <p className="text-xs text-gray-400 mt-1">
            我的余额：{formatUnits(balance, USDT_DECIMALS)} USDT
          </p>
        )}

        {/* 错误信息（截断显示） */}
        {flowState === "error" && errorMsg && (
          <p
            className="text-red-500 text-xs mt-2 line-clamp-2"
            title={errorMsg}
          >
            {errorMsg.includes("User rejected")
              ? "您已取消交易"
              : "交易失败，请重试"}
          </p>
        )}

        <button
          onClick={handleClick}
          disabled={buttonDisabled}
          className={buttonClass()}
        >
          {isLoading && (
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin flex-shrink-0" />
          )}
          {buttonLabel()}
        </button>

        {/* 两步流程进度提示 */}
        {(flowState === "approving" ||
          flowState === "approve-confirming" ||
          flowState === "buying" ||
          flowState === "buy-confirming") && (
          <div className="mt-2 flex items-center gap-2">
            <div
              className={`h-1.5 flex-1 rounded-full ${
                flowState === "approve-confirming" ||
                flowState === "buying" ||
                flowState === "buy-confirming"
                  ? "bg-green-400"
                  : "bg-blue-300 animate-pulse"
              }`}
            />
            <div
              className={`h-1.5 flex-1 rounded-full ${
                flowState === "buy-confirming"
                  ? "bg-green-400"
                  : flowState === "buying"
                  ? "bg-blue-300 animate-pulse"
                  : "bg-gray-200"
              }`}
            />
            <span className="text-xs text-gray-400 flex-shrink-0">
              {flowState === "approve-confirming" ||
              flowState === "approving"
                ? "步骤 1/2"
                : "步骤 2/2"}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
