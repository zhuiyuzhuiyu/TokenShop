import { useState } from "react";
import { useWriteContract, useWaitForTransactionReceipt, useReadContract, useBalance } from "wagmi";
import { parseUnits, formatEther } from "viem";
import { TOKEN_SHOP_ADDRESS, USDT_DECIMALS, SIMPLE_SWAP_ADDRESS } from "../config/contracts";
import TokenShopABI from "../abis/TokenShop.json";
import SimpleSwapABI from "../abis/SimpleSwap.json";
import { useProducts } from "../hooks/useProducts";

type Tab = "add" | "products" | "swap";

interface Props {
  onSuccess?: () => void;
}

function useTx() {
  const { writeContract, data: txHash, isPending, error, reset } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  return { writeContract, isPending, isConfirming, isSuccess, error, reset, isLoading: isPending || isConfirming };
}

// ── Tab 1：添加商品 ─────────────────────────────────
function AddProductTab({ onSuccess }: { onSuccess?: () => void }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [imageURI, setImageURI] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const tx = useTx();

  if (tx.isSuccess && !successMsg) {
    setSuccessMsg(`商品「${name}」添加成功！`);
    setName(""); setPrice(""); setImageURI("");
    tx.reset();
    onSuccess?.();
    setTimeout(() => setSuccessMsg(""), 4000);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !price) return;
    setSuccessMsg("");
    tx.writeContract({
      address: TOKEN_SHOP_ADDRESS,
      abi: TokenShopABI,
      functionName: "addProduct",
      args: [name.trim(), parseUnits(price, USDT_DECIMALS), imageURI.trim()],
    });
  }

  return (
    <div>
      {successMsg && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-2 rounded-lg">✅ {successMsg}</div>}
      {tx.error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-2 rounded-lg">
          ❌ {tx.error.message.includes("User rejected") ? "已取消" : "交易失败，请重试"}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">商品名称 <span className="text-red-500">*</span></label>
          <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="例如：高级会员资格" required
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">价格（USDT）<span className="text-red-500">*</span></label>
          <div className="relative">
            <input type="number" value={price} onChange={e => setPrice(e.target.value)} placeholder="例如：10" min="0.000001" step="any" required
              className="w-full border border-gray-200 rounded-lg px-3 py-2 pr-16 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">USDT</span>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">图片 URL（可选）</label>
          <input type="url" value={imageURI} onChange={e => setImageURI(e.target.value)} placeholder="https://example.com/image.jpg"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" />
          {imageURI && (
            <img src={imageURI} alt="预览" className="mt-2 h-20 w-32 object-cover rounded-lg border border-gray-200"
              onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
          )}
        </div>
        <button type="submit" disabled={tx.isLoading || !name.trim() || !price}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2">
          {tx.isLoading && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
          {tx.isPending ? "等待钱包确认..." : tx.isConfirming ? "上链中..." : "确认添加商品"}
        </button>
      </form>
    </div>
  );
}

// ── Tab 2：商品上下架 ───────────────────────────────
function ProductsTab() {
  const { data: products, refetch } = useProducts();
  const tx = useTx();
  const [pendingId, setPendingId] = useState<bigint | null>(null);
  const [successId, setSuccessId] = useState<bigint | null>(null);

  if (tx.isSuccess && pendingId !== null && successId !== pendingId) {
    setSuccessId(pendingId);
    tx.reset();
    refetch();
    setTimeout(() => { setSuccessId(null); setPendingId(null); }, 3000);
  }

  function handleToggle(productId: bigint, active: boolean) {
    setPendingId(productId);
    tx.writeContract({
      address: TOKEN_SHOP_ADDRESS,
      abi: TokenShopABI,
      functionName: "setProductActive",
      args: [productId, !active],
    });
  }

  if (!products || (products as any[]).length === 0) {
    return <p className="text-sm text-gray-400 text-center py-6">暂无上架商品</p>;
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-gray-400 mb-3">下架后用户不可购买，可随时重新上架</p>
      {(products as any[]).map((product) => (
        <div key={String(product.id)} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3">
          <div>
            <p className="text-sm font-medium text-gray-800">{product.name}</p>
            <p className="text-xs text-gray-400">{Number(product.price) / 10 ** USDT_DECIMALS} USDT</p>
          </div>
          <div className="flex items-center gap-2">
            {successId === product.id && <span className="text-xs text-green-600">✅ 已更新</span>}
            <button
              onClick={() => handleToggle(product.id, product.active)}
              disabled={tx.isLoading && pendingId === product.id}
              className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors flex items-center gap-1
                ${product.active
                  ? "bg-red-100 hover:bg-red-200 text-red-700"
                  : "bg-green-100 hover:bg-green-200 text-green-700"
                } disabled:opacity-50`}
            >
              {tx.isLoading && pendingId === product.id && (
                <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
              )}
              {product.active ? "下架" : "重新上架"}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Tab 3：SimpleSwap 管理 ─────────────────────────
function SwapAdminTab() {
  const [newRate, setNewRate] = useState("");
  const [rateSuccess, setRateSuccess] = useState(false);
  const [withdrawSuccess, setWithdrawSuccess] = useState(false);

  const rateTx = useTx();
  const withdrawTx = useTx();

  const { data: currentRate, refetch: refetchRate } = useReadContract({
    address: SIMPLE_SWAP_ADDRESS,
    abi: SimpleSwapABI,
    functionName: "rate",
    query: { enabled: !!SIMPLE_SWAP_ADDRESS },
  });

  const { data: contractEthBalance, refetch: refetchBalance } = useBalance({
    address: SIMPLE_SWAP_ADDRESS,
  });

  if (rateTx.isSuccess && !rateSuccess) {
    setRateSuccess(true);
    setNewRate("");
    rateTx.reset();
    refetchRate();
    setTimeout(() => setRateSuccess(false), 3000);
  }

  if (withdrawTx.isSuccess && !withdrawSuccess) {
    setWithdrawSuccess(true);
    withdrawTx.reset();
    refetchBalance();
    setTimeout(() => setWithdrawSuccess(false), 3000);
  }

  function handleSetRate(e: React.FormEvent) {
    e.preventDefault();
    if (!newRate || !SIMPLE_SWAP_ADDRESS) return;
    rateTx.writeContract({
      address: SIMPLE_SWAP_ADDRESS,
      abi: SimpleSwapABI,
      functionName: "setRate",
      args: [BigInt(newRate)],
    });
  }

  function handleWithdraw() {
    if (!SIMPLE_SWAP_ADDRESS) return;
    withdrawTx.writeContract({
      address: SIMPLE_SWAP_ADDRESS,
      abi: SimpleSwapABI,
      functionName: "withdrawETH",
    });
  }

  if (!SIMPLE_SWAP_ADDRESS) {
    return <p className="text-sm text-gray-400 text-center py-6">SimpleSwap 合约未部署</p>;
  }

  const ethBalance = contractEthBalance ? Number(formatEther(contractEthBalance.value)) : 0;

  return (
    <div className="space-y-6">
      {/* 修改汇率 */}
      <div>
        <h4 className="text-sm font-semibold text-gray-700 mb-1">修改兑换汇率</h4>
        <p className="text-xs text-gray-400 mb-3">
          当前汇率：1 ETH = <span className="font-medium text-gray-700">{currentRate ? Number(currentRate as bigint).toLocaleString() : "..."} USDT</span>
        </p>
        {rateSuccess && <div className="mb-3 text-sm text-green-600 bg-green-50 border border-green-200 rounded-lg px-3 py-2">✅ 汇率已更新</div>}
        {rateTx.error && <div className="mb-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">❌ {rateTx.error.message.includes("User rejected") ? "已取消" : "交易失败"}</div>}
        <form onSubmit={handleSetRate} className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="number" value={newRate} onChange={e => setNewRate(e.target.value)}
              placeholder={`新汇率，当前 ${currentRate ? Number(currentRate as bigint) : "..."}`}
              min="1" step="1"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 pr-24 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">USDT / ETH</span>
          </div>
          <button type="submit" disabled={rateTx.isLoading || !newRate}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors flex items-center gap-1.5">
            {rateTx.isLoading && <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
            {rateTx.isPending ? "确认中..." : rateTx.isConfirming ? "上链中..." : "更新汇率"}
          </button>
        </form>
      </div>

      <div className="border-t border-gray-100" />

      {/* 提取 ETH */}
      <div>
        <h4 className="text-sm font-semibold text-gray-700 mb-1">提取合约 ETH</h4>
        <p className="text-xs text-gray-400 mb-3">
          合约当前余额：<span className="font-medium text-gray-700">{ethBalance.toFixed(6)} ETH</span>
          <span className="text-gray-300 mx-2">·</span>
          用户兑换时发送的 ETH 会积累在此
        </p>
        {withdrawSuccess && <div className="mb-3 text-sm text-green-600 bg-green-50 border border-green-200 rounded-lg px-3 py-2">✅ ETH 已提取到 owner 钱包</div>}
        {withdrawTx.error && <div className="mb-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">❌ {withdrawTx.error.message.includes("User rejected") ? "已取消" : "交易失败"}</div>}
        <button
          onClick={handleWithdraw}
          disabled={withdrawTx.isLoading || ethBalance === 0}
          className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium px-4 py-2.5 rounded-lg transition-colors flex items-center gap-2"
        >
          {withdrawTx.isLoading && <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
          {withdrawTx.isPending ? "等待钱包确认..." : withdrawTx.isConfirming ? "上链中..." : `提取全部 ETH（${ethBalance.toFixed(6)}）`}
        </button>
        {ethBalance === 0 && <p className="text-xs text-gray-400 mt-2">合约内暂无 ETH 可提取</p>}
      </div>
    </div>
  );
}

// ── 主组件 ────────────────────────────────────────
export default function AdminPanel({ onSuccess }: Props) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("add");

  const tabs: { key: Tab; label: string }[] = [
    { key: "add", label: "🛍️ 添加商品" },
    { key: "products", label: "📋 商品管理" },
    { key: "swap", label: "⚙️ 兑换设置" },
  ];

  return (
    <div className="mb-8">
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors mb-3"
      >
        <span className={`inline-block transition-transform duration-200 ${open ? "rotate-90" : ""}`}>▶</span>
        <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-0.5 rounded-full font-bold mr-1">OWNER</span>
        管理面板
      </button>

      {open && (
        <div className="bg-white border border-blue-100 rounded-xl shadow-sm overflow-hidden">
          {/* Tab 导航 */}
          <div className="flex border-b border-gray-100">
            {tabs.map(t => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex-1 text-sm font-medium py-3 px-2 transition-colors ${
                  tab === t.key
                    ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
                    : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {tab === "add" && <AddProductTab onSuccess={onSuccess} />}
            {tab === "products" && <ProductsTab />}
            {tab === "swap" && <SwapAdminTab />}
          </div>
        </div>
      )}
    </div>
  );
}
