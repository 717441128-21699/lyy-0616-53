import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { useAuth } from '../../context/AuthContext';
import { productApi } from '../../services/products';
import { Product } from '../../types';

export default function StoreProducts() {
  const { store } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editPrice, setEditPrice] = useState<number>(0);

  useEffect(() => {
    if (store) {
      loadProducts();
    }
  }, [store]);

  const loadProducts = () => {
    if (!store) return;
    setLoading(true);
    productApi.getStoreProducts(store.id).then(data => {
      setProducts(data);
      setLoading(false);
    });
  };

  const startEdit = (p: Product) => {
    setEditingId(p.id);
    setEditPrice(p.custom_price || p.base_price);
  };

  const savePrice = (p: Product) => {
    if (!store) return;
    const minPrice = p.base_price * (1 - p.max_discount_rate);
    if (editPrice < minPrice) {
      alert(`优惠价格不得低于基础价格的${((1 - p.max_discount_rate) * 100).toFixed(0)}%（最低￥${minPrice.toFixed(2)}）`);
      return;
    }
    if (editPrice > p.base_price) {
      alert('优惠价格不得高于基础价格');
      return;
    }
    productApi.updateStorePrice(store.id, p.id, {
      custom_price: editPrice,
      discount_active: editPrice < p.base_price,
    }).then(() => {
      setEditingId(null);
      loadProducts();
    });
  };

  const toggleDiscount = (p: Product) => {
    if (!store) return;
    productApi.updateStorePrice(store.id, p.id, {
      discount_active: !p.discount_active,
    }).then(() => loadProducts());
  };

  return (
    <Layout role="store">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">商品价格</h1>
          <p className="text-sm text-gray-500">在总部授权范围内设置本店价格优惠</p>
        </div>

        <div className="card overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-gray-500">加载中...</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr className="text-left text-gray-600">
                  <th className="px-6 py-3 font-medium">商品名称</th>
                  <th className="px-6 py-3 font-medium">分类</th>
                  <th className="px-6 py-3 font-medium">总部基准价</th>
                  <th className="px-6 py-3 font-medium">最低允许价</th>
                  <th className="px-6 py-3 font-medium">本店售价</th>
                  <th className="px-6 py-3 font-medium">优惠状态</th>
                  <th className="px-6 py-3 font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {products.map(p => {
                  const minPrice = p.base_price * (1 - p.max_discount_rate);
                  const currentPrice = (p.discount_active && p.custom_price) ? p.custom_price : p.base_price;
                  const isEditing = editingId === p.id;

                  return (
                    <tr key={p.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="px-6 py-4 font-medium text-gray-900">{p.name}</td>
                      <td className="px-6 py-4">
                        <span className="badge bg-blue-50 text-blue-700">{p.category || '-'}</span>
                      </td>
                      <td className="px-6 py-4 text-gray-500">¥{p.base_price.toFixed(2)}</td>
                      <td className="px-6 py-4 text-orange-600 font-medium">¥{minPrice.toFixed(2)}</td>
                      <td className="px-6 py-4">
                        {isEditing ? (
                          <input
                            type="number"
                            step="0.01"
                            min={minPrice}
                            max={p.base_price}
                            className="input w-28"
                            value={editPrice}
                            onChange={e => setEditPrice(parseFloat(e.target.value))}
                          />
                        ) : (
                          <span className={`text-lg font-bold ${p.discount_active ? 'text-red-600' : 'text-gray-900'}`}>
                            ¥{currentPrice.toFixed(2)}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {p.discount_active ? (
                          <span className="badge bg-red-100 text-red-700">优惠中</span>
                        ) : (
                          <span className="badge bg-gray-100 text-gray-600">原价</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {isEditing ? (
                          <div className="flex gap-2">
                            <button onClick={() => savePrice(p)} className="btn btn-success text-xs py-1.5">保存</button>
                            <button onClick={() => setEditingId(null)} className="btn btn-secondary text-xs py-1.5">取消</button>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <button onClick={() => startEdit(p)} className="text-primary-600 hover:text-primary-700">设置价格</button>
                            <button
                              onClick={() => toggleDiscount(p)}
                              className={p.discount_active ? 'text-gray-600 hover:text-gray-700' : 'text-orange-600 hover:text-orange-700'}
                            >
                              {p.discount_active ? '停止优惠' : '启用优惠'}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </Layout>
  );
}
