import { useState } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract, useBalance } from "wagmi";
import { parseEther, formatUnits, formatEther } from "viem";
import { SIMPLE_SWAP_ADDRESS, USDT_ADDRESS, USDT_DECIMALS } from "../config/contracts";
import SimpleSwapABI from "../abis/SimpleSwap.json";
import MockUSDTABI from "../abis/MockUSDT.json";

export default function SwapPanel() {
  const { address } = useAccount();
  const [ethInput, setEthInput] = useState("");
  const [open, setOpen] = useState(false);

  // 读取汇率
  const { data: rate } = useReadContract({
    address: SIMPLE_SWAP_ADDRESS,
    abi: SimpleSwapABI,
    functionName: "rate",
    query: { enabled: !!SIMPLE_SWAP_ADDRESS },
  });

  // 读取用户 ETH 余额
  const { data: ethBalance } = useBalance({ address });

  // 读取用户 USDT 余额
  const { data: usdtBalance, refetch: refetchUSDT } = useReadContract({
    address: USDT_ADDRESS,
    abi: MockUSDTABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  // 写合约：发送 ETH 兑换 USDT
  const { writeContract, data: txHash, isPending, error, reset } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  // 清除成功状态
  if (isSuccess && ethInput) {
    refetchUSDT();
    setTimeout(() => { setEthInput(""); reset(); }, 2000);
  }

  // 预估获得的 USDT
  const rateNum = rate ? Number(rate as bigint) : 3000;
  const estimatedUSDT = ethInput && !isNaN(Number(ethInput))
    ? Number(ethInput) * rateNum
    : 0;

  function handleSwap() {
    if (!ethInput || !SIMPLE_SWAP_ADDRESS) return;
    reset();
    writeContract({
      address: SIMPLE_SWAP_ADDRESS,
      abi: SimpleSwapABI,
      functionName: "swapETHForUSDT",
      value: parseEther(ethInput),
    });
  }

  const isLoading = isPending || isConfirming;
  const ethBalanceNum = ethBalance ? Number(formatEther(ethBalance.value)) : 0;
  const usdtBalanceNum = usdtBalance ? Number(formatUnits(usdtBalance as bigint, USDT_DECIMALS)) : 0;
  const inputNum = Number(ethInput);
  const insufficient = inputNum > 0 && inputNum > ethBalanceNum;

  if (!SIMPLE_SWAP_ADDRESS) return null;

  return (
    <div className="mb-6">
      {/* 折叠按钮 */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-emerald-600 transition-colors mb-3"
      >
        <span className={`inline-block transition-transform duration-200 ${open ? "rotate-90" : ""}`}>▶</span>
        <span className="text-lg">🔄</span>
        ETH → USDT 兑换
        <span className="text-xs text-gray-400 ml-1">（1 ETH = {rateNum.toLocaleString()} USDT）</span>
      </button>

      {open && (
        <div className="bg-white border border-emerald-100 rounded-xl p-5 shadow-sm">
          <h3 className="text-base font-bold text-gray-800 mb-4">🔄 ETH 兑换 USDT</h3>

          {/* 余额显示 */}
          <div className="flex gap-4 mb-4 text-xs text-gray-500">
            <span>ETH 余额：<span className="font-medium text-gray-700">{ethBalanceNum.toFixed(4)} ETH</span></span>
            <span>USDT 余额：<span className="font-medium text-gray-700">{usdtBalanceNum.toLocaleString()} USDT</span></span>
          </div>

          {/* 输入区 */}
          <div className="space-y-3">
            {/* ETH 输入 */}
            <div className="bg-gray-50 rounded-xl p-3 border border-gray-200">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs text-gray-400">支付</span>
                <button
                  onClick={() => setEthInput((ethBalanceNum * 0.99).toFixed(6))}
                  className="text-xs text-emerald-600 hover:underline"
                >
                  最大
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={ethInput}
                  onChange={(e) => setEthInput(e.target.value)}
                  placeholder="0.00"
                  min="0"
                  step="0.001"
                  className="flex-1 bg-transparent text-xl font-semibold text-gray-800 outline-none placeholder-gray-300"
                />
                <div className="flex items-center gap-1.5 bg-gray-200 px-3 py-1.5 rounded-full">
                  <span className="text-sm font-bold text-gray-700">ETH</span>
                </div>
              </div>
              {insufficient && (
                <p className="text-xs text-red-500 mt-1">ETH 余额不足</p>
              )}
            </div>

            {/* 箭头 */}
            <div className="flex justify-center text-gray-400 text-lg">↓</div>

            {/* USDT 输出（只读） */}
            <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-100">
              <span className="text-xs text-gray-400">获得（预估）</span>
              <div className="flex items-center gap-2 mt-1">
                <span className="flex-1 text-xl font-semibold text-emerald-700">
                  {estimatedUSDT > 0 ? estimatedUSDT.toLocaleString() : "0.00"}
                </span>
                <div className="flex items-center gap-1.5 bg-emerald-200 px-3 py-1.5 rounded-full">
                  <span className="text-sm font-bold text-emerald-800">USDT</span>
                </div>
              </div>
            </div>
          </div>

          {/* 汇率说明 */}
          <p className="text-xs text-gray-400 mt-2 text-center">
            汇率：1 ETH = {rateNum.toLocaleString()} USDT（固定汇率，由合约 owner 设定）
          </p>

          {/* 错误 */}
          {error && (
            <p className="text-xs text-red-500 mt-2">
              {error.message.includes("User rejected") ? "已取消交易" : "兑换失败，请重试"}
            </p>
          )}

          {/* 成功 */}
          {isSuccess && (
            <div className="mt-2 text-xs text-emerald-600 text-center font-medium">
              ✅ 兑换成功！USDT 已到账
            </div>
          )}

          {/* 兑换按钮 */}
          <button
            onClick={handleSwap}
            disabled={isLoading || !ethInput || inputNum <= 0 || insufficient}
            className="mt-4 w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            {isLoading && (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            )}
            {isPending ? "等待钱包确认..." : isConfirming ? "兑换上链中..." : isSuccess ? "兑换成功 ✓" : "确认兑换"}
          </button>
        </div>
      )}
    </div>
  );
}
