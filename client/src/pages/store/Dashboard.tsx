import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { useAuth } from '../../context/AuthContext';
import { orderApi } from '../../services/orders';
import { inventoryApi } from '../../services/inventory';
import { announcementApi } from '../../services/announcements';
import { analyticsApi } from '../../services/analytics';
import { StoreSummary, Inventory, Announcement, SalesTrend } from '../../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import dayjs from 'dayjs';

export default function StoreDashboard() {
  const { store } = useAuth();
  const [summary, setSummary] = useState<StoreSummary | null>(null);
  const [lowStock, setLowStock] = useState<Inventory[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [trend, setTrend] = useState<SalesTrend[]>([]);

  useEffect(() => {
    if (store) {
      const startDate = dayjs().subtract(30, 'day').format('YYYY-MM-DD');
      const endDate = dayjs().format('YYYY-MM-DD');
      orderApi.getStoreSummary(store.id, { start_date: startDate, end_date: endDate }).then(setSummary);
      inventoryApi.getLowStock(store.id).then(setLowStock);
      announcementApi.getMy().then(data => setAnnouncements(data.slice(0, 5)));
      analyticsApi.getStoreTrend(store.id, { dimension: 'day', start_date: startDate, end_date: endDate }).then(setTrend);
    }
  }, [store]);

  const stats = [
    { label: '门店销售额', value: summary ? `¥${summary.total_sales.toLocaleString()}` : '-', color: 'bg-blue-500', icon: '💰' },
    { label: '订单总数', value: summary ? summary.order_count.toLocaleString() : '-', color: 'bg-green-500', icon: '🧾' },
    { label: '客单价', value: summary ? `¥${summary.avg_order_value.toFixed(2)}` : '-', color: 'bg-purple-500', icon: '📊' },
    { label: '复购率', value: summary ? `${(summary.repeat_rate * 100).toFixed(1)}%` : '-', color: 'bg-orange-500', icon: '🔄' },
  ];

  return (
    <Layout role="store">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{store?.name}</h1>
          <p className="text-gray-500 mt-1">{store?.address}</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((stat, idx) => (
            <div key={idx} className="card p-5">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 ${stat.color} rounded-lg flex items-center justify-center text-white text-lg`}>
                  {stat.icon}
                </div>
                <div>
                  <p className="text-sm text-gray-500">{stat.label}</p>
                  <p className="text-xl font-bold text-gray-900">{stat.value}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="card p-5 lg:col-span-2">
            <h3 className="font-semibold text-gray-900 mb-4">近30天销售趋势</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value: number) => `¥${value.toLocaleString()}`} />
                  <Line type="monotone" dataKey="total_sales" stroke="#3b82f6" strokeWidth={2} dot={false} name="销售额" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-4">库存告急预警</h3>
            {lowStock.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <span className="text-4xl block mb-2">✅</span>
                暂无库存告急商品
              </div>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {lowStock.map(item => (
                  <div key={item.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900 text-sm">{item.product_name}</p>
                      <p className="text-xs text-gray-500">
                        当前库存: <span className="text-red-600 font-semibold">{item.quantity}</span> / 预警线: {item.warning_threshold}
                      </p>
                    </div>
                    <span className="badge status-pending">告急</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4">最新通知公告</h3>
          {announcements.length === 0 ? (
            <div className="text-center py-6 text-gray-500">暂无公告</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {announcements.map(ann => (
                <div key={ann.id} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {!ann.is_read && <span className="w-2 h-2 bg-red-500 rounded-full"></span>}
                    <div>
                      <p className="font-medium text-gray-900 text-sm">{ann.title}</p>
                      <p className="text-xs text-gray-500">{new Date(ann.created_at).toLocaleDateString('zh-CN')} · {ann.creator_name}</p>
                    </div>
                  </div>
                  <span className={`badge ${ann.is_read ? 'bg-gray-100 text-gray-600' : 'status-pending'}`}>
                    {ann.is_read ? '已读' : '未读'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
