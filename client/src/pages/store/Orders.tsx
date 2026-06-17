import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { useAuth } from '../../context/AuthContext';
import { orderApi } from '../../services/orders';
import { Order, Product } from '../../types';
import { productApi } from '../../services/products';
import dayjs from 'dayjs';

export default function StoreOrders() {
  const { store } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [createForm, setCreateForm] = useState<{ customer_phone: string; items: Array<{ product_id: number; quantity: number }> }>({
    customer_phone: '',
    items: [{ product_id: 0, quantity: 1 }],
  });

  useEffect(() => {
    if (store) {
      loadOrders();
      productApi.getStoreProducts(store.id).then(setProducts);
    }
  }, [store, page]);

  const loadOrders = () => {
    if (!store) return;
    orderApi.list({ store_id: store.id, page, page_size: pageSize }).then(res => {
      setOrders(res.data);
      setTotal(res.pagination.total);
    });
  };

  const viewDetail = (id: number) => {
    orderApi.get(id).then(setViewingOrder);
  };

  const addItem = () => {
    setCreateForm({ ...createForm, items: [...createForm.items, { product_id: 0, quantity: 1 }] });
  };

  const removeItem = (idx: number) => {
    const items = [...createForm.items];
    items.splice(idx, 1);
    setCreateForm({ ...createForm, items });
  };

  const updateItem = (idx: number, field: string, value: any) => {
    const items = [...createForm.items];
    (items[idx] as any)[field] = value;
    setCreateForm({ ...createForm, items });
  };

  const submitOrder = () => {
    const validItems = createForm.items.filter(i => i.product_id > 0 && i.quantity > 0);
    if (validItems.length === 0) {
      alert('请至少添加一个商品');
      return;
    }
    if (!store) return;
    orderApi.create({ store_id: store.id, customer_phone: createForm.customer_phone, items: validItems }).then(() => {
      setShowCreate(false);
      setCreateForm({ customer_phone: '', items: [{ product_id: 0, quantity: 1 }] });
      loadOrders();
    });
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <Layout role="store">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">订单管理</h1>
          <button onClick={() => setShowCreate(true)} className="btn btn-primary">
            + 新建订单
          </button>
        </div>

        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr className="text-left text-gray-600">
                <th className="px-6 py-3 font-medium">订单号</th>
                <th className="px-6 py-3 font-medium">下单时间</th>
                <th className="px-6 py-3 font-medium">联系电话</th>
                <th className="px-6 py-3 font-medium">订单金额</th>
                <th className="px-6 py-3 font-medium">状态</th>
                <th className="px-6 py-3 font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(o => (
                <tr key={o.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-6 py-4 font-mono text-xs text-gray-600">{o.order_no}</td>
                  <td className="px-6 py-4">{new Date(o.created_at).toLocaleString('zh-CN')}</td>
                  <td className="px-6 py-4">{o.customer_phone || '-'}</td>
                  <td className="px-6 py-4 font-semibold text-primary-600">¥{o.total_amount.toFixed(2)}</td>
                  <td className="px-6 py-4">
                    <span className={`badge ${o.status === 'completed' ? 'status-completed' : 'status-pending'}`}>
                      {o.status === 'completed' ? '已完成' : '待处理'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button onClick={() => viewDetail(o.id)} className="text-primary-600 hover:text-primary-700">详情</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div className="px-6 py-4 flex items-center justify-between border-t border-gray-100">
              <p className="text-sm text-gray-500">共 {total} 条订单</p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn btn-secondary text-sm disabled:opacity-50"
                >
                  上一页
                </button>
                <span className="px-3 py-2 text-sm text-gray-600">第 {page} / {totalPages} 页</span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="btn btn-secondary text-sm disabled:opacity-50"
                >
                  下一页
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {viewingOrder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold">订单详情</h3>
                <p className="text-xs text-gray-500 font-mono mt-1">{viewingOrder.order_no}</p>
              </div>
              <span className={`badge ${viewingOrder.status === 'completed' ? 'status-completed' : 'status-pending'}`}>
                {viewingOrder.status === 'completed' ? '已完成' : '待处理'}
              </span>
            </div>
            <div className="space-y-2 text-sm mb-4">
              <p><span className="text-gray-500">下单时间：</span>{new Date(viewingOrder.created_at).toLocaleString('zh-CN')}</p>
              <p><span className="text-gray-500">联系电话：</span>{viewingOrder.customer_phone || '-'}</p>
            </div>
            <div className="border-t border-b py-4">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-500 text-left">
                    <th className="pb-2 font-medium">商品</th>
                    <th className="pb-2 font-medium text-right">单价</th>
                    <th className="pb-2 font-medium text-right">数量</th>
                    <th className="pb-2 font-medium text-right">小计</th>
                  </tr>
                </thead>
                <tbody>
                  {viewingOrder.items?.map(item => (
                    <tr key={item.id}>
                      <td className="py-2">{item.product_name}</td>
                      <td className="py-2 text-right">¥{item.unit_price.toFixed(2)}</td>
                      <td className="py-2 text-right">× {item.quantity}</td>
                      <td className="py-2 text-right font-medium">¥{item.subtotal.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end items-center gap-2 mt-4">
              <span className="text-gray-500">订单总额：</span>
              <span className="text-2xl font-bold text-primary-600">¥{viewingOrder.total_amount.toFixed(2)}</span>
            </div>
            <button onClick={() => setViewingOrder(null)} className="btn btn-secondary w-full mt-6">关闭</button>
          </div>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">新建订单</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">客户手机号</label>
                <input
                  className="input"
                  value={createForm.customer_phone}
                  onChange={e => setCreateForm({ ...createForm, customer_phone: e.target.value })}
                  placeholder="选填，用于复购率统计"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-700">商品明细</label>
                  <button onClick={addItem} className="text-sm text-primary-600 hover:text-primary-700">+ 添加商品</button>
                </div>
                <div className="space-y-2">
                  {createForm.items.map((item, idx) => (
                    <div key={idx} className="flex gap-2">
                      <select
                        className="input flex-1"
                        value={item.product_id}
                        onChange={e => updateItem(idx, 'product_id', parseInt(e.target.value))}
                      >
                        <option value={0}>选择商品</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name} - ¥{(p.discount_active && p.custom_price ? p.custom_price : p.base_price).toFixed(2)}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        className="input w-24"
                        value={item.quantity}
                        onChange={e => updateItem(idx, 'quantity', parseInt(e.target.value) || 1)}
                      />
                      {createForm.items.length > 1 && (
                        <button onClick={() => removeItem(idx)} className="text-red-500 px-2">×</button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={submitOrder} className="btn btn-primary flex-1">提交订单</button>
              <button onClick={() => setShowCreate(false)} className="btn btn-secondary flex-1">取消</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
