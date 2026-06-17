import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { storeApi } from '../../services/stores';
import { Store } from '../../types';

export default function HQStoreApplications() {
  const [applications, setApplications] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = () => {
    setLoading(true);
    storeApi.list({ status: 'pending' }).then(data => {
      setApplications(data);
      setLoading(false);
    });
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleApprove = (id: number) => {
    if (confirm('确定通过该加盟申请吗？通过后将自动下发商品和库存模板。')) {
      storeApi.approve(id).then(() => {
        loadData();
      });
    }
  };

  const handleReject = (id: number) => {
    if (confirm('确定拒绝该加盟申请吗？')) {
      storeApi.reject(id).then(() => loadData());
    }
  };

  return (
    <Layout role="hq">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">加盟审核</h1>

        <div className="card overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-gray-500">加载中...</div>
          ) : applications.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <span className="text-5xl block mb-4">🎉</span>
              <p>暂无待审核的加盟申请</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {applications.map(app => (
                <div key={app.id} className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">{app.name}</h3>
                        <span className="badge status-pending">待审核</span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm text-gray-600">
                        <div>
                          <span className="text-gray-400">区域：</span>
                          {app.region || '-'}
                        </div>
                        <div>
                          <span className="text-gray-400">地址：</span>
                          {app.address}
                        </div>
                        <div>
                          <span className="text-gray-400">营业时间：</span>
                          {app.business_hours || '-'}
                        </div>
                        <div>
                          <span className="text-gray-400">负责人：</span>
                          {app.manager_name}
                        </div>
                        <div>
                          <span className="text-gray-400">联系电话：</span>
                          {app.manager_phone}
                        </div>
                        <div>
                          <span className="text-gray-400">申请时间：</span>
                          {new Date(app.created_at).toLocaleString('zh-CN')}
                        </div>
                      </div>
                      {app.apply_reason && (
                        <div className="mt-3 bg-gray-50 rounded-lg p-3 text-sm text-gray-600">
                          <span className="text-gray-400">申请理由：</span>
                          {app.apply_reason}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2 ml-4">
                      <button onClick={() => handleApprove(app.id)} className="btn btn-success">
                        通过审核
                      </button>
                      <button onClick={() => handleReject(app.id)} className="btn btn-danger">
                        拒绝
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
