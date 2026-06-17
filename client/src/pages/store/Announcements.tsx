import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { announcementApi } from '../../services/announcements';
import { Announcement } from '../../types';

export default function StoreAnnouncements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewingAnn, setViewingAnn] = useState<Announcement | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    setLoading(true);
    announcementApi.getMy().then(data => {
      setAnnouncements(data);
      setLoading(false);
    });
  };

  const openAnnouncement = (ann: Announcement) => {
    setViewingAnn(ann);
    if (!ann.is_read) {
      announcementApi.markRead(ann.id).then(() => {
        loadData();
      });
    }
  };

  const unreadCount = announcements.filter(a => !a.is_read).length;

  return (
    <Layout role="store">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">
            通知公告
            {unreadCount > 0 && (
              <span className="ml-3 bg-red-500 text-white text-sm rounded-full px-3 py-0.5">
                {unreadCount} 条未读
              </span>
            )}
          </h1>
        </div>

        <div className="card overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-gray-500">加载中...</div>
          ) : announcements.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <span className="text-5xl block mb-4">📢</span>
              <p>暂无通知公告</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {announcements.map(ann => (
                <div
                  key={ann.id}
                  className={`p-5 hover:bg-gray-50 cursor-pointer transition-colors ${!ann.is_read ? 'bg-blue-50/50' : ''}`}
                  onClick={() => openAnnouncement(ann)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 flex-1">
                      {!ann.is_read && <span className="w-2.5 h-2.5 bg-red-500 rounded-full mt-1.5 flex-shrink-0"></span>}
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className={`font-semibold ${!ann.is_read ? 'text-gray-900' : 'text-gray-700'}`}>
                            {ann.title}
                          </h3>
                          <span className={`badge ${ann.target_type === 'all' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                            {ann.target_type === 'all' ? '全员通知' : '定向通知'}
                          </span>
                        </div>
                        <p className="text-gray-600 text-sm line-clamp-2">{ann.content}</p>
                        <p className="text-xs text-gray-400 mt-2">
                          发布人：{ann.creator_name} · {new Date(ann.created_at).toLocaleString('zh-CN')}
                          {ann.read_at && ` · 已读时间：${new Date(ann.read_at).toLocaleString('zh-CN')}`}
                        </p>
                      </div>
                    </div>
                    <div className="ml-4">
                      {ann.is_read ? (
                        <span className="text-gray-400 text-sm">已读</span>
                      ) : (
                        <span className="text-primary-600 text-sm font-medium">查看 →</span>
                      )}
                    </div>
                    </div>
                    </div>
                    ))}
                    </div>
                    )}
                    </div>
                    </div>

      {viewingAnn && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-xl font-semibold">{viewingAnn.title}</h3>
                <div className="flex items-center gap-3 mt-2">
                  <span className={`badge ${viewingAnn.target_type === 'all' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                    {viewingAnn.target_type === 'all' ? '全员通知' : '定向通知'}
                  </span>
                  <span className="text-sm text-gray-500">
                    发布人：{viewingAnn.creator_name} · {new Date(viewingAnn.created_at).toLocaleString('zh-CN')}
                  </span>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 rounded-lg p-5 whitespace-pre-wrap text-gray-700 leading-relaxed">
              {viewingAnn.content}
            </div>
            <div className="mt-6">
              <button onClick={() => setViewingAnn(null)} className="btn btn-primary w-full">我已知晓</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
