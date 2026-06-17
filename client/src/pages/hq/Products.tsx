import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { productApi } from '../../services/products';
import { Product } from '../../types';

export default function HQProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<Partial<Product>>({});

  useEffect(() => {
    productApi.getCategories().then(setCategories);
    loadProducts();
  }, [filterCategory]);

  const loadProducts = () => {
    setLoading(true);
    const params: any = {};
    if (filterCategory) params.category = filterCategory;
    productApi.list(params).then(data => {
      setProducts(data);
      setLoading(false);
    });
  };

  const openCreate = () => {
    setEditingProduct(null);
    setForm({ status: 'active', max_discount_rate: 0.2 });
    setShowModal(true);
  };

  const openEdit = (p: Product) => {
    setEditingProduct(p);
    setForm({
      name: p.name,
      category: p.category,
      base_price: p.base_price,
      unit: p.unit,
      description: p.description,
      max_discount_rate: p.max_discount_rate,
      status: p.status,
    });
    setShowModal(true);
  };

  const saveProduct = () => {
    if (editingProduct) {
      productApi.update(editingProduct.id, form).then(() => {
        setShowModal(false);
        loadProducts();
      });
    } else {
      productApi.create(form).then(() => {
        setShowModal(false);
        loadProducts();
      });
    }
  };

  const toggleStatus = (p: Product) => {
    const newStatus = p.status === 'active' ? 'inactive' : 'active';
    if (confirm(`确定${newStatus === 'active' ? '上架' : '下架'}该商品吗？`)) {
      productApi.update(p.id, { status: newStatus }).then(() => loadProducts());
    }
  };

  return (
    <Layout role="hq">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">商品管理</h1>
          <button onClick={openCreate} className="btn btn-primary">
            + 新增商品
          </button>
        </div>

        <div className="card p-4">
          <label className="block text-sm text-gray-600 mb-1">商品分类</label>
          <select className="input max-w-xs" value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
            <option value="">全部分类</option>
            {categories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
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
                  <th className="px-6 py-3 font-medium">基础售价</th>
                  <th className="px-6 py-3 font-medium">单位</th>
                  <th className="px-6 py-3 font-medium">最大折扣率</th>
                  <th className="px-6 py-3 font-medium">状态</th>
                  <th className="px-6 py-3 font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {products.map(p => (
                  <tr key={p.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">{p.name}</td>
                    <td className="px-6 py-4">
                      <span className="badge bg-blue-50 text-blue-700">{p.category || '-'}</span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-primary-600">¥{p.base_price.toFixed(2)}</td>
                    <td className="px-6 py-4">{p.unit || '-'}</td>
                    <td className="px-6 py-4">{(p.max_discount_rate * 100).toFixed(0)}%</td>
                    <td className="px-6 py-4">
                      <span className={`badge ${p.status === 'active' ? 'status-active' : 'status-closed'}`}>
                        {p.status === 'active' ? '上架' : '下架'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(p)} className="text-primary-600 hover:text-primary-700">编辑</button>
                        <button onClick={() => toggleStatus(p)} className={p.status === 'active' ? 'text-red-600 hover:text-red-700' : 'text-green-600 hover:text-green-700'}>
                          {p.status === 'active' ? '下架' : '上架'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
            <h3 className="text-lg font-semibold mb-4">{editingProduct ? '编辑商品' : '新增商品'}</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">商品名称 *</label>
                  <input className="input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">分类</label>
                  <input className="input" value={form.category || ''} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="如：咖啡、甜点" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">基础售价 *</label>
                  <input type="number" step="0.01" className="input" value={form.base_price || ''} onChange={e => setForm({ ...form, base_price: parseFloat(e.target.value) })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">单位</label>
                  <input className="input" value={form.unit || ''} onChange={e => setForm({ ...form, unit: e.target.value })} placeholder="如：杯、个、块" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">最大折扣率</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="0.9"
                  className="input"
                  value={form.max_discount_rate ?? 0.2}
                  onChange={e => setForm({ ...form, max_discount_rate: parseFloat(e.target.value) })}
                />
                <p className="text-xs text-gray-500 mt-1">门店可设置的最低价格 = 基础价格 × (1 - 折扣率)，例如 0.2 表示最多优惠20%</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">商品描述</label>
                <textarea className="input min-h-[80px]" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={saveProduct} className="btn btn-primary flex-1">保存</button>
              <button onClick={() => setShowModal(false)} className="btn btn-secondary flex-1">取消</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
