import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { useAuth } from '../../context/AuthContext';
import { transferApi } from '../../services/transfers';
import { storeApi } from '../../services/stores';
import { productApi } from '../../services/products';
import { TransferRequest, Store, Product } from '../../types';

export default function StoreTransfers() {
  const { store } = useAuth();
  const [requests, setRequests] = useState<TransferRequest[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    to_store_id: 0,
    product_id: 0,
    quantity: 1,
    reason: '',
  });

  useEffect(() => {
    loadRequests();
    if (store) {
      storeApi.list({ status: 'active' }).then(data => setStores(data.filter(s => s.id !== store.id)));
      productApi.getStoreProducts(store.id).then(setProducts);
    }
  }, [store]);

  const loadRequests = () => {
    transferApi.list().then(setRequests);
  };

  const submitRequest = () => {
    if (!form.product_id || !form.quantity) {
      alert('请填写商品和数量');
      return;
    }
    if (!store) return;
    transferApi.create({
      from_store_id: store.id,
      to_store_id: form.to_store_id || undefined,
      product_id: form.product_id,
      quantity: form.quantity,
      reason: form.reason || undefined,
    }).then(() => {
      setShowCreate(false);
      setForm({ to_store_id: 0, product_id: 0, quantity: 1, reason: '' });
      loadRequests();
    });
  };

  const getStatusBadge = (status: string) => {
    const map: Record<string, string> = {
      pending: 'badge status-pending',
      approved: 'badge status-approved',
      completed: 'badge status-completed',
      rejected: 'badge status-rejected',
    };
    const labelMap: Record<string, string> = {
      pending: '待审批',
      approved: '已批准',
      completed: '已完成',
      rejected: '已拒绝',
    };
    return <span className={map[status]}>{labelMap[status]}</span>;
  };

  return (
    <Layout role="store">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">库存调拨</h1>
          <button onClick={() => setShowCreate(true)} className="btn btn-primary">
            + 发起调拨申请
          </button>
        </div>

        <div className="card overflow-hidden">
          {requests.length === 0 ? (
            <div className="p-12 text-center text-gray-500">暂无调拨申请记录</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr className="text-left text-gray-600">
                  <th className="px-6 py-3 font-medium">申请时间</th>
                  <th className="px-6 py-3 font-medium">调出门店</th>
                  <th className="px-6 py-3 font-medium">调入门店</th>
                  <th className="px-6 py-3 font-medium">商品</th>
                  <th className="px-6 py-3 font-medium">数量</th>
                  <th className="px-6 py-3 font-medium">原因</th>
                  <th className="px-6 py-3 font-medium">状态</th>
                </tr>
              </thead>
              <tbody>
                {requests.map(req => (
                  <tr key={req.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-6 py-4">{new Date(req.created_at).toLocaleString('zh-CN')}</td>
                    <td className="px-6 py-4">{req.from_store_name}</td>
                    <td className="px-6 py-4">{req.to_store_name || '（未指定，等待总部分配）'}</td>
                    <td className="px-6 py-4 font-medium">{req.product_name}</td>
                    <td className="px-6 py-4">{req.quantity} {req.unit}</td>
                    <td className="px-6 py-4 text-gray-500 max-w-[150px] truncate">{req.reason || '-'}</td>
                    <td className="px-6 py-4">{getStatusBadge(req.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
            <h3 className="text-lg font-semibold mb-4">发起调拨申请</h3>
            <div className="space-y-4">
              <div className="bg-blue-50 rounded-lg p-3 text-sm text-blue-700">
                当前门店将作为调出门店，请选择需要调入的目标门店（可选，不选则由总部分配）
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">目标门店</label>
                <select
                  className="input"
                  value={form.to_store_id}
                  onChange={e => setForm({ ...form, to_store_id: parseInt(e.target.value) })}
                >
                  <option value={0}>不指定（由总部分配）</option>
                  {stores.map(s => (
                    <option key={s.id} value={s.id}>{s.name} - {s.region}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">调拨商品 *</label>
                <select
                  className="input"
                  value={form.product_id}
                  onChange={e => setForm({ ...form, product_id: parseInt(e.target.value) })}
                >
                  <option value={0}>请选择商品</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name}（库存：{p.stock_quantity ?? 0}）
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">数量 *</label>
                <input
                  type="number"
                  min="1"
                  className="input"
                  value={form.quantity}
                  onChange={e => setForm({ ...form, quantity: parseInt(e.target.value) || 1 })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">调拨原因</label>
                <textarea
                  className="input min-h-[80px]"
                  value={form.reason}
                  onChange={e => setForm({ ...form, reason: e.target.value })}
                  placeholder="例如：本店库存告急，急需补货"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={submitRequest} className="btn btn-primary flex-1">提交申请</button>
              <button onClick={() => setShowCreate(false)} className="btn btn-secondary flex-1">取消</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
