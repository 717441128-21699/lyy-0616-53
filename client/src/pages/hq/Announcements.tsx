import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { announcementApi } from '../../services/announcements';
import { storeApi } from '../../services/stores';
import { Announcement, Store } from '../../types';

export default function HQAnnouncements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [viewingAnn, setViewingAnn] = useState<Announcement | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    title: '',
    content: '',
    target_type: 'all' as 'all' | 'specified',
    store_ids: [] as number[],
  });

  const loadData = () => {
    setLoading(true);
    announcementApi.list().then(data => {
      setAnnouncements(data);
      setLoading(false);
    });
    storeApi.list({ status: 'active' }).then(setStores);
  };

  useEffect(() => {
    loadData();
  }, []);

  const submitForm = () => {
    if (!form.title || !form.content) {
      alert('请填写标题和内容');
      return;
    }
    if (form.target_type === 'specified' && form.store_ids.length === 0) {
      alert('请选择至少一个门店');
      return;
    }
    announcementApi.create(form).then(() => {
      setShowModal(false);
      setForm({ title: '', content: '', target_type: 'all', store_ids: [] });
      loadData();
    });
  };

  const viewDetail = (id: number) => {
    announcementApi.get(id).then(data => setViewingAnn(data));
  };

  return (
    <Layout role="hq">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">通知公告</h1>
          <button onClick={() => setShowModal(true)} className="btn btn-primary">
            + 发布公告
          </button>
        </div>

        <div className="card overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-gray-500">加载中...</div>
          ) : announcements.length === 0 ? (
            <div className="p-12 text-center text-gray-500">暂无公告</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {announcements.map(ann => (
                <div key={ann.id} className="p-5 hover:bg-gray-50 cursor-pointer" onClick={() => viewDetail(ann.id)}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-gray-900">{ann.title}</h3>
                        <span className={`badge ${ann.target_type === 'all' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                          {ann.target_type === 'all' ? '全员通知' : '指定门店'}
                        </span>
                      </div>
                      <p className="text-gray-600 text-sm line-clamp-2">{ann.content}</p>
                      <p className="text-xs text-gray-400 mt-2">
                        发布人：{ann.creator_name} · {new Date(ann.created_at).toLocaleString('zh-CN')}
                      </p>
                    </div>
                    <span className="text-primary-600 text-sm">查看详情 →</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">发布公告</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">公告标题 *</label>
                <input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">接收对象 *</label>
                <select
                  className="input"
                  value={form.target_type}
                  onChange={e => setForm({ ...form, target_type: e.target.value as any })}
                >
                  <option value="all">所有门店</option>
                  <option value="specified">指定门店</option>
                </select>
              </div>
              {form.target_type === 'specified' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">选择门店</label>
                  <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto border border-gray-200 rounded-lg p-3">
                    {stores.map(s => (
                      <label key={s.id} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={form.store_ids.includes(s.id)}
                          onChange={e => {
                            if (e.target.checked) {
                              setForm({ ...form, store_ids: [...form.store_ids, s.id] });
                            } else {
                              setForm({ ...form, store_ids: form.store_ids.filter(id => id !== s.id) });
                            }
                          }}
                        />
                        <span className="text-sm">{s.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">公告内容 *</label>
                <textarea
                  className="input min-h-[120px]"
                  value={form.content}
                  onChange={e => setForm({ ...form, content: e.target.value })}
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={submitForm} className="btn btn-primary flex-1">发布</button>
              <button onClick={() => setShowModal(false)} className="btn btn-secondary flex-1">取消</button>
            </div>
          </div>
        </div>
      )}

      {viewingAnn && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-xl font-semibold">{viewingAnn.title}</h3>
                <p className="text-sm text-gray-500 mt-1">
                  发布人：{viewingAnn.creator_name} · {new Date(viewingAnn.created_at).toLocaleString('zh-CN')}
                </p>
              </div>
              <span className={`badge ${viewingAnn.target_type === 'all' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                {viewingAnn.target_type === 'all' ? '全员通知' : '指定门店'}
              </span>
            </div>
            <div className="bg-gray-50 rounded-lg p-4 whitespace-pre-wrap text-gray-700 mb-6">
              {viewingAnn.content}
            </div>
            {viewingAnn.targets && viewingAnn.targets.length > 0 && (
              <div>
                <h4 className="font-medium text-gray-900 mb-3">接收状态</h4>
                <div className="max-h-60 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr className="text-left text-gray-500">
                        <th className="px-3 py-2 font-medium">门店</th>
                        <th className="px-3 py-2 font-medium">状态</th>
                        <th className="px-3 py-2 font-medium">阅读时间</th>
                      </tr>
                    </thead>
                    <tbody>
                      {viewingAnn.targets.map(t => (
                        <tr key={t.id} className="border-t border-gray-100">
                          <td className="px-3 py-2">{t.store_name}</td>
                          <td className="px-3 py-2">
                            {t.is_read ? (
                              <span className="badge bg-green-100 text-green-700">已读</span>
                            ) : (
                              <span className="badge bg-yellow-100 text-yellow-700">未读</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-gray-500">
                            {t.read_at ? new Date(t.read_at).toLocaleString('zh-CN') : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            <div className="mt-6">
              <button onClick={() => setViewingAnn(null)} className="btn btn-secondary w-full">关闭</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
