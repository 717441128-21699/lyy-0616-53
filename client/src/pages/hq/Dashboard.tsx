import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { analyticsApi } from '../../services/analytics';
import { AnalyticsOverview, SalesTrend, TopProduct, StoreStats } from '../../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from 'recharts';
import dayjs from 'dayjs';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function HQDashboard() {
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [trend, setTrend] = useState<SalesTrend[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [stores, setStores] = useState<StoreStats[]>([]);

  useEffect(() => {
    const startDate = dayjs().subtract(30, 'day').format('YYYY-MM-DD');
    const endDate = dayjs().format('YYYY-MM-DD');
    
    analyticsApi.getOverview({ start_date: startDate, end_date: endDate }).then(setOverview);
    analyticsApi.getSalesTrend({ dimension: 'day', start_date: startDate, end_date: endDate }).then(setTrend);
    analyticsApi.getTopProducts({ limit: 5, start_date: startDate, end_date: endDate }).then(setTopProducts);
    analyticsApi.getStoreComparison({ start_date: startDate, end_date: endDate }).then(setStores);
  }, []);

  const stats = [
    { label: '总销售额', value: overview ? `¥${overview.total_sales.toLocaleString()}` : '-', color: 'bg-blue-500', icon: '💰' },
    { label: '订单总数', value: overview ? overview.total_orders.toLocaleString() : '-', color: 'bg-green-500', icon: '🧾' },
    { label: '客单价', value: overview ? `¥${overview.avg_order_value.toFixed(2)}` : '-', color: 'bg-purple-500', icon: '📊' },
    { label: '活跃门店', value: overview ? overview.active_store_count : '-', color: 'bg-orange-500', icon: '🏪' },
    { label: '在架商品', value: overview ? overview.active_product_count : '-', color: 'bg-pink-500', icon: '📦' },
    { label: '待处理申请', value: overview ? overview.pending_applications + overview.pending_transfers : '-', color: 'bg-red-500', icon: '⏰' },
  ];

  return (
    <Layout role="hq">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">工作台</h1>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-4">近30天销售趋势</h3>
            <div className="h-72">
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
            <h3 className="font-semibold text-gray-900 mb-4">各门店销售额对比</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stores.slice(0, 6)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value: number) => `¥${value.toLocaleString()}`} />
                  <Bar dataKey="total_sales" fill="#10b981" name="销售额" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-4">热销商品 TOP5</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={topProducts}
                    dataKey="total_sales"
                    nameKey="product_name"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={(e) => `${e.product_name}: ¥${e.total_sales.toLocaleString()}`}
                  >
                    {topProducts.map((_, idx) => (
                      <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => `¥${value.toLocaleString()}`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-4">门店运营指标</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-left text-gray-500">
                    <th className="pb-3 font-medium">门店</th>
                    <th className="pb-3 font-medium">销售额</th>
                    <th className="pb-3 font-medium">订单数</th>
                    <th className="pb-3 font-medium">客单价</th>
                    <th className="pb-3 font-medium">复购率</th>
                  </tr>
                </thead>
                <tbody>
                  {stores.slice(0, 6).map((s, idx) => (
                    <tr key={idx} className="border-b border-gray-100">
                      <td className="py-3 font-medium text-gray-900">{s.name}</td>
                      <td className="py-3">¥{s.total_sales.toLocaleString()}</td>
                      <td className="py-3">{s.order_count}</td>
                      <td className="py-3">¥{s.avg_order_value.toFixed(2)}</td>
                      <td className="py-3">
                        <span className="badge bg-green-100 text-green-700">
                          {(s.repeat_rate * 100).toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
