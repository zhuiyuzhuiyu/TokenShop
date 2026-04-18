import { formatUnits } from "viem";
import type { Address } from "viem";
import { useMyPurchases } from "../hooks/useMyPurchases";
import { USDT_DECIMALS } from "../config/contracts";
import { type Product } from "../hooks/useProducts";

interface Props {
  address: Address;
}

export default function MyPurchases({ address }: Props) {
  const { data, isLoading } = useMyPurchases(address);
  const purchases = data as Product[] | undefined;

  if (isLoading) return null;
  if (!purchases || purchases.length === 0) return null;

  return (
    <section className="mt-12">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">我已购买的商品</h2>
        <span className="text-sm text-gray-500 bg-green-100 text-green-700 px-3 py-1 rounded-full">
          已购 {purchases.length} 件
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {purchases.map((product) => (
          <div
            key={product.id.toString()}
            className="bg-white rounded-xl shadow-sm border border-green-100 overflow-hidden flex flex-col"
          >
            <div className="relative">
              <img
                src={product.imageURI}
                alt={product.name}
                className="w-full h-32 object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    "https://placehold.co/400x300/e2e8f0/94a3b8?text=商品图片";
                }}
              />
              {/* 已购买角标 */}
              <div className="absolute top-2 right-2 bg-green-500 text-white text-xs font-bold px-2 py-0.5 rounded-full shadow">
                已购买
              </div>
            </div>
            <div className="p-3 flex-1">
              <p className="font-semibold text-gray-800 text-sm truncate">
                {product.name}
              </p>
              <p className="text-green-600 text-sm font-medium mt-0.5">
                {formatUnits(product.price, USDT_DECIMALS)} USDT
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
