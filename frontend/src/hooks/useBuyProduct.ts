import { useState, useEffect } from "react";
import {
  useAccount,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { maxUint256 } from "viem";
import { TOKEN_SHOP_ADDRESS, USDT_ADDRESS } from "../config/contracts";
import TokenShopABI from "../abis/TokenShop.json";
import MockUSDTABI from "../abis/MockUSDT.json";
import { useUSDTData } from "./useAllowance";

export type FlowState =
  | "idle"
  | "approving"
  | "approve-confirming"
  | "buying"
  | "buy-confirming"
  | "done"
  | "error";

/**
 * 管理"授权 → 购买"两步流程的状态机：
 *
 * idle
 *  → [需要授权] → approving → approve-confirming
 *      → [自动触发] → buying → buy-confirming → done
 *  → [已有足够授权] → buying → buy-confirming → done
 *  → [任意错误] → error
 */
export function useBuyProduct(productId: bigint, price: bigint) {
  const { address } = useAccount();
  const [flowState, setFlowState] = useState<FlowState>("idle");
  const [errorMsg, setErrorMsg] = useState<string>("");

  const { allowance, balance, refetch: refetchUSDT } = useUSDTData(address);

  // --- 写合约 hooks ---
  const {
    writeContract: writeApprove,
    data: approveTxHash,
    isPending: isApproveWalletPending,
    error: approveError,
    reset: resetApprove,
  } = useWriteContract();

  const {
    writeContract: writeBuy,
    data: buyTxHash,
    isPending: isBuyWalletPending,
    error: buyError,
    reset: resetBuy,
  } = useWriteContract();

  // --- 等待交易确认 hooks ---
  const { isLoading: isApproveConfirming, isSuccess: isApproveConfirmed } =
    useWaitForTransactionReceipt({ hash: approveTxHash });

  const { isLoading: isBuyConfirming, isSuccess: isBuyConfirmed } =
    useWaitForTransactionReceipt({ hash: buyTxHash });

  // 派生状态
  const needsApproval = allowance < price;
  const insufficientBalance = balance < price;

  // approve 确认后 → 自动触发 buy
  useEffect(() => {
    if (isApproveConfirmed && flowState === "approve-confirming") {
      // 先刷新 allowance 缓存，避免合约端校验失败
      refetchUSDT().then(() => {
        setFlowState("buying");
        writeBuy({
          address: TOKEN_SHOP_ADDRESS,
          abi: TokenShopABI,
          functionName: "buyProduct",
          args: [productId],
        });
      });
    }
  }, [isApproveConfirmed, flowState]);

  // buy 确认后 → done
  useEffect(() => {
    if (isBuyConfirmed && flowState === "buy-confirming") {
      setFlowState("done");
      refetchUSDT();
    }
  }, [isBuyConfirmed, flowState]);

  // 更新 approve-confirming 状态
  useEffect(() => {
    if (isApproveConfirming && flowState === "approving") {
      setFlowState("approve-confirming");
    }
  }, [isApproveConfirming, flowState]);

  // 更新 buy-confirming 状态
  useEffect(() => {
    if (isBuyConfirming && flowState === "buying") {
      setFlowState("buy-confirming");
    }
  }, [isBuyConfirming, flowState]);

  // 处理错误
  useEffect(() => {
    const err = approveError || buyError;
    if (err && !isApproveWalletPending && !isBuyWalletPending) {
      if (flowState !== "idle" && flowState !== "done") {
        setFlowState("error");
        setErrorMsg(err.message || "交易失败");
      }
    }
  }, [approveError, buyError]);

  // --- 操作函数 ---
  function handleApprove() {
    setFlowState("approving");
    setErrorMsg("");
    writeApprove({
      address: USDT_ADDRESS,
      abi: MockUSDTABI,
      functionName: "approve",
      args: [TOKEN_SHOP_ADDRESS, maxUint256], // 授权最大额度，避免重复授权
    });
  }

  function handleBuy() {
    setFlowState("buying");
    setErrorMsg("");
    writeBuy({
      address: TOKEN_SHOP_ADDRESS,
      abi: TokenShopABI,
      functionName: "buyProduct",
      args: [productId],
    });
  }

  function handleClick() {
    if (needsApproval) {
      handleApprove();
    } else {
      handleBuy();
    }
  }

  function reset() {
    setFlowState("idle");
    setErrorMsg("");
    resetApprove();
    resetBuy();
  }

  const isLoading = [
    "approving",
    "approve-confirming",
    "buying",
    "buy-confirming",
  ].includes(flowState);

  return {
    needsApproval,
    insufficientBalance,
    flowState,
    errorMsg,
    isLoading,
    handleClick,
    reset,
  };
}
