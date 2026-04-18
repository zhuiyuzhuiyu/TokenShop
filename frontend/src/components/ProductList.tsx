import { useProducts, type Product } from "../hooks/useProducts";
import ProductCard from "./ProductCard";

export default function ProductList() {
  const { data, isLoading, error } = useProducts();
  console.log(error, 6);
  if (isLoading) {
    return (
      <section>
        <h2 className="text-2xl font-bold text-gray-800 mb-6">全部商品</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-white rounded-xl shadow-md overflow-hidden animate-pulse"
            >
              <div className="w-full h-48 bg-gray-200" />
              <div className="p-4 space-y-3">
                <div className="h-5 bg-gray-200 rounded w-3/4" />
                <div className="h-6 bg-gray-200 rounded w-1/2" />
                <div className="h-10 bg-gray-200 rounded" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section>
        <h2 className="text-2xl font-bold text-gray-800 mb-6">全部商品</h2>
        <div className="text-center py-16 bg-white rounded-xl shadow-md">
          <div className="text-4xl mb-3">⚠️</div>
          <p className="text-gray-600 font-medium">加载商品失败</p>
          <p className="text-gray-400 text-sm mt-1">
            请确认已连接正确的网络，合约地址已正确配置
          </p>
        </div>
      </section>
    );
  }

  const products = data as Product[] | undefined;

  if (!products || products.length === 0) {
    return (
      <section>
        <h2 className="text-2xl font-bold text-gray-800 mb-6">全部商品</h2>
        <div className="text-center py-16 bg-white rounded-xl shadow-md">
          <div className="text-4xl mb-3">🛒</div>
          <p className="text-gray-600 font-medium">暂无商品</p>
          <p className="text-gray-400 text-sm mt-1">合约 owner 尚未添加商品</p>
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">全部商品</h2>
        <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
          共 {products.length} 件
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {products.map((product) => (
          <ProductCard key={product.id.toString()} product={product} />
        ))}
      </div>
    </section>
  );
}
