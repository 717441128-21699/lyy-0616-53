import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { storeApi } from '../../services/stores';
import { Store } from '../../types';

export default function HQStores() {
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterRegion, setFilterRegion] = useState<string>('');
  const [regions, setRegions] = useState<string[]>([]);
  const [editingStore, setEditingStore] = useState<Store | null>(null);
  const [editForm, setEditForm] = useState<Partial<Store>>({});

  useEffect(() => {
    storeApi.getRegions().then(setRegions);
    loadStores();
  }, [filterStatus, filterRegion]);

  const loadStores = () => {
    setLoading(true);
    const params: any = {};
    if (filterStatus) params.status = filterStatus;
    if (filterRegion) params.region = filterRegion;
    storeApi.list(params).then(data => {
      setStores(data);
      setLoading(false);
    });
  };

  const handleClose = (id: number) => {
    if (confirm('确定要关闭该门店吗？')) {
      storeApi.close(id).then(() => loadStores());
    }
  };

  const openEdit = (store: Store) => {
    setEditingStore(store);
    setEditForm({
      name: store.name,
      address: store.address,
      business_hours: store.business_hours,
      manager_name: store.manager_name,
      manager_phone: store.manager_phone,
      region: store.region,
    });
  };

  const saveEdit = () => {
    if (editingStore) {
      storeApi.update(editingStore.id, editForm).then(() => {
        setEditingStore(null);
        loadStores();
      });
    }
  };

  const getStatusBadge = (status: Store['status']) => {
    const map: Record<string, string> = {
      pending: 'badge status-pending',
      active: 'badge status-active',
      rejected: 'badge status-rejected',
      closed: 'badge status-closed',
    };
    const labelMap: Record<string, string> = {
      pending: '待审核',
      active: '营业中',
      rejected: '已拒绝',
      closed: '已关闭',
    };
    return <span className={map[status]}>{labelMap[status]}</span>;
  };

  return (
    <Layout role="hq">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">门店管理</h1>
        </div>

        <div className="card p-4 flex flex-wrap gap-4">
          <div>
            <label className="block text-sm text-gray-600 mb-1">门店状态</label>
            <select className="input" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="">全部状态</option>
              <option value="pending">待审核</option>
              <option value="active">营业中</option>
              <option value="rejected">已拒绝</option>
              <option value="closed">已关闭</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">所属区域</label>
            <select className="input" value={filterRegion} onChange={e => setFilterRegion(e.target.value)}>
              <option value="">全部区域</option>
              {regions.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="card overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-gray-500">加载中...</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr className="text-left text-gray-600">
                  <th className="px-6 py-3 font-medium">门店名称</th>
                  <th className="px-6 py-3 font-medium">区域</th>
                  <th className="px-6 py-3 font-medium">地址</th>
                  <th className="px-6 py-3 font-medium">负责人</th>
                  <th className="px-6 py-3 font-medium">营业时间</th>
                  <th className="px-6 py-3 font-medium">状态</th>
                  <th className="px-6 py-3 font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {stores.map(store => (
                  <tr key={store.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">{store.name}</td>
                    <td className="px-6 py-4">{store.region || '-'}</td>
                    <td className="px-6 py-4 text-gray-600 max-w-[200px] truncate">{store.address}</td>
                    <td className="px-6 py-4">
                      <div>
                        <p>{store.manager_name}</p>
                        <p className="text-gray-500 text-xs">{store.manager_phone}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">{store.business_hours || '-'}</td>
                    <td className="px-6 py-4">{getStatusBadge(store.status)}</td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(store)} className="text-primary-600 hover:text-primary-700">编辑</button>
                        {store.status === 'active' && (
                          <button onClick={() => handleClose(store.id)} className="text-red-600 hover:text-red-700">关闭</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {editingStore && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
            <h3 className="text-lg font-semibold mb-4">编辑门店信息</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">门店名称</label>
                <input className="input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">区域</label>
                <input className="input" value={editForm.region || ''} onChange={e => setEditForm({ ...editForm, region: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">地址</label>
                <input className="input" value={editForm.address || ''} onChange={e => setEditForm({ ...editForm, address: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">负责人</label>
                  <input className="input" value={editForm.manager_name || ''} onChange={e => setEditForm({ ...editForm, manager_name: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">联系电话</label>
                  <input className="input" value={editForm.manager_phone || ''} onChange={e => setEditForm({ ...editForm, manager_phone: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">营业时间</label>
                <input className="input" value={editForm.business_hours || ''} onChange={e => setEditForm({ ...editForm, business_hours: e.target.value })} />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={saveEdit} className="btn btn-primary flex-1">保存</button>
              <button onClick={() => setEditingStore(null)} className="btn btn-secondary flex-1">取消</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
