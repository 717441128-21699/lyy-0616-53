import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { transferApi } from '../../services/transfers';
import { TransferRequest } from '../../types';

export default function HQTransfers() {
  const [requests, setRequests] = useState<TransferRequest[]>([]);
  const [records, setRecords] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'pending' | 'all' | 'records'>('pending');
  const [loading, setLoading] = useState(true);

  const loadData = () => {
    setLoading(true);
    if (activeTab === 'records') {
      transferApi.getRecords().then(data => {
        setRecords(data);
        setLoading(false);
      });
    } else {
      const params = activeTab === 'pending' ? { status: 'pending' } : {};
      transferApi.list(params).then(data => {
        setRequests(data);
        setLoading(false);
      });
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const handleApprove = (id: number) => {
    if (confirm('确定批准该调拨申请？批准后将自动更新库存。')) {
      transferApi.approve(id).then(() => loadData());
    }
  };

  const handleReject = (id: number) => {
    if (confirm('确定拒绝该调拨申请？')) {
      transferApi.reject(id).then(() => loadData());
    }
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
    <Layout role="hq">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">调拨审批</h1>

        <div className="flex gap-2 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-4 py-3 text-sm font-medium border-b-2 -mb-px ${
              activeTab === 'pending' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            待审批
          </button>
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-3 text-sm font-medium border-b-2 -mb-px ${
              activeTab === 'all' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            全部申请
          </button>
          <button
            onClick={() => setActiveTab('records')}
            className={`px-4 py-3 text-sm font-medium border-b-2 -mb-px ${
              activeTab === 'records' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            调拨流水
          </button>
        </div>

        {activeTab === 'records' ? (
          <div className="card overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-gray-500">加载中...</div>
            ) : records.length === 0 ? (
              <div className="p-12 text-center text-gray-500">暂无调拨流水记录</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr className="text-left text-gray-600">
                    <th className="px-6 py-3 font-medium">调拨时间</th>
                    <th className="px-6 py-3 font-medium">调出门店</th>
                    <th className="px-6 py-3 font-medium">调入门店</th>
                    <th className="px-6 py-3 font-medium">商品</th>
                    <th className="px-6 py-3 font-medium">数量</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map(r => (
                    <tr key={r.id} className="border-b border-gray-100">
                      <td className="px-6 py-4">{new Date(r.created_at).toLocaleString('zh-CN')}</td>
                      <td className="px-6 py-4">{r.from_store_name}</td>
                      <td className="px-6 py-4">{r.to_store_name}</td>
                      <td className="px-6 py-4 font-medium">{r.product_name}</td>
                      <td className="px-6 py-4">{r.quantity} {r.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : (
          <div className="card overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-gray-500">加载中...</div>
            ) : requests.length === 0 ? (
              <div className="p-12 text-center text-gray-500">
                <span className="text-5xl block mb-4">🎉</span>
                <p>{activeTab === 'pending' ? '暂无待审批的调拨申请' : '暂无调拨申请记录'}</p>
              </div>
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
                    {activeTab === 'pending' && <th className="px-6 py-3 font-medium">操作</th>}
                  </tr>
                </thead>
                <tbody>
                  {requests.map(req => (
                    <tr key={req.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="px-6 py-4">{new Date(req.created_at).toLocaleString('zh-CN')}</td>
                      <td className="px-6 py-4">{req.from_store_name}</td>
                      <td className="px-6 py-4">{req.to_store_name || '（未指定）'}</td>
                      <td className="px-6 py-4 font-medium">{req.product_name}</td>
                      <td className="px-6 py-4">{req.quantity} {req.unit}</td>
                      <td className="px-6 py-4 text-gray-500 max-w-[150px] truncate">{req.reason || '-'}</td>
                      <td className="px-6 py-4">{getStatusBadge(req.status)}</td>
                      {activeTab === 'pending' && (
                        <td className="px-6 py-4">
                          <div className="flex gap-2">
                            <button onClick={() => handleApprove(req.id)} className="btn btn-success text-xs py-1.5">批准</button>
                            <button onClick={() => handleReject(req.id)} className="btn btn-danger text-xs py-1.5">拒绝</button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
