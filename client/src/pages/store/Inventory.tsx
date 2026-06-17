import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { useAuth } from '../../context/AuthContext';
import { inventoryApi } from '../../services/inventory';
import { Inventory } from '../../types';

export default function StoreInventory() {
  const { store } = useAuth();
  const [inventory, setInventory] = useState<Inventory[]>([]);
  const [loading, setLoading] = useState(true);
  const [onlyLow, setOnlyLow] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('');

  useEffect(() => {
    if (store) {
      loadData();
    }
  }, [store, onlyLow]);

  const loadData = () => {
    if (!store) return;
    setLoading(true);
    inventoryApi.getStoreInventory(store.id, { low_stock: onlyLow }).then(data => {
      setInventory(data);
      setLoading(false);
    });
  };

  const categories = [...new Set(inventory.map(i => i.category).filter(Boolean))];
  const filtered = categoryFilter ? inventory.filter(i => i.category === categoryFilter) : inventory;

  const getStockStatus = (item: Inventory) => {
    if (item.quantity <= item.warning_threshold) {
      return <span className="badge status-pending">告急</span>;
    } else if (item.quantity <= item.warning_threshold * 2) {
      return <span className="badge bg-yellow-100 text-yellow-700">偏低</span>;
    }
    return <span className="badge status-active">充足</span>;
  };

  return (
    <Layout role="store">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">库存管理</h1>

        <div className="card p-4 flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-sm text-gray-600 mb-1">商品分类</label>
            <select className="input" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
              <option value="">全部分类</option>
              {categories.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={onlyLow}
              onChange={e => setOnlyLow(e.target.checked)}
              className="w-4 h-4 text-primary-600 rounded"
            />
            <span className="text-sm text-gray-700">仅看库存告急</span>
          </label>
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
                  <th className="px-6 py-3 font-medium">单位</th>
                  <th className="px-6 py-3 font-medium">当前库存</th>
                  <th className="px-6 py-3 font-medium">预警阈值</th>
                  <th className="px-6 py-3 font-medium">库存状态</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(item => (
                  <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">{item.product_name}</td>
                    <td className="px-6 py-4">
                      <span className="badge bg-blue-50 text-blue-700">{item.category || '-'}</span>
                    </td>
                    <td className="px-6 py-4">{item.unit || '-'}</td>
                    <td className="px-6 py-4">
                      <span className={`font-semibold ${item.quantity <= item.warning_threshold ? 'text-red-600' : 'text-gray-900'}`}>
                        {item.quantity}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-500">{item.warning_threshold}</td>
                    <td className="px-6 py-4">{getStockStatus(item)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </Layout>
  );
}
