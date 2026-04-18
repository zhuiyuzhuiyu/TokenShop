import { useAccount, useChainId } from "wagmi";
import ConnectWallet from "./components/ConnectWallet";
import ProductList from "./components/ProductList";
import MyPurchases from "./components/MyPurchases";
import AdminPanel from "./components/AdminPanel";
import FaucetButton from "./components/FaucetButton";
import ImportTokenButton from "./components/ImportTokenButton";
import SwapPanel from "./components/SwapPanel";
import { useIsOwner } from "./hooks/useIsOwner";
import { hardhatLocal } from "./config/wagmi";

export default function App() {
  const { address, isConnected } = useAccount();
  const { isOwner } = useIsOwner();
  const chainId = useChainId();
  const isLocalNetwork = chainId === hardhatLocal.id;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* 顶部导航 */}
      <header className="bg-white/80 backdrop-blur-sm shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
              T
            </div>
            <h1 className="text-xl font-bold text-gray-900">Token Shop</h1>
            <span className="text-xs text-gray-400 hidden sm:inline">
              链上商店
            </span>
            {isOwner && (
              <span className="text-xs bg-yellow-100 text-yellow-800 font-bold px-2 py-0.5 rounded-full hidden sm:inline">
                OWNER
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            {/* 本地测试网才显示 USDT 水龙头 */}
            {isConnected && isLocalNetwork && <FaucetButton />}
            {isConnected && <ImportTokenButton />}
            <ConnectWallet />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {!isConnected ? (
          /* 未连接钱包时的引导界面 */
          <div className="text-center py-24">
            <div className="text-6xl mb-6">🛍️</div>
            <h2 className="text-3xl font-bold text-gray-800 mb-3">
              欢迎来到链上商店
            </h2>
            <p className="text-gray-500 mb-2">
              使用 USDT 购买链上商品，所有交易记录永久上链
            </p>
            <p className="text-gray-400 text-sm mb-8">
              请先连接钱包以浏览和购买商品
            </p>
            <ConnectWallet />
          </div>
        ) : (
          <>
            {/* 管理员面板：仅 owner 可见 */}
            {isOwner && <AdminPanel />}

            {/* ETH → USDT 兑换面板 */}
            <SwapPanel />

            {/* 商品列表 */}
            <ProductList />

            {/* 我的购买记录 */}
            <MyPurchases address={address!} />
          </>
        )}
      </main>

      {/* 底部 */}
      <footer className="text-center py-8 text-gray-400 text-xs mt-12">
        Token Shop · 基于 Sepolia 测试网 · ERC20 USDT 支付
      </footer>
    </div>
  );
}
