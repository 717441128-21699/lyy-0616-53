import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { useAuth } from '../../context/AuthContext';
import { orderApi } from '../../services/orders';
import { analyticsApi } from '../../services/analytics';
import { StoreSummary, SalesTrend } from '../../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import dayjs from 'dayjs';

export default function StoreAnalytics() {
  const { store } = useAuth();
  const [range, setRange] = useState<number>(30);
  const [summary, setSummary] = useState<StoreSummary | null>(null);
  const [trend, setTrend] = useState<SalesTrend[]>([]);
  const [todaySummary, setTodaySummary] = useState<StoreSummary | null>(null);

  useEffect(() => {
    if (store) {
      const startDate = dayjs().subtract(range, 'day').format('YYYY-MM-DD');
      const endDate = dayjs().format('YYYY-MM-DD');
      const today = dayjs().format('YYYY-MM-DD');

      orderApi.getStoreSummary(store.id, { start_date: startDate, end_date: endDate }).then(setSummary);
      orderApi.getStoreSummary(store.id, { start_date: today, end_date: today }).then(setTodaySummary);
      analyticsApi.getStoreTrend(store.id, { dimension: 'day', start_date: startDate, end_date: endDate }).then(setTrend);
    }
  }, [store, range]);

  return (
    <Layout role="store">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">营业数据</h1>
          <select className="input max-w-xs" value={range} onChange={e => setRange(parseInt(e.target.value))}>
            <option value={7}>近7天</option>
            <option value={30}>近30天</option>
            <option value={90}>近90天</option>
          </select>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card p-5 border-l-4 border-l-blue-500">
            <p className="text-sm text-gray-500">今日销售额</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">¥{todaySummary?.total_sales.toLocaleString() || '0'}</p>
          </div>
          <div className="card p-5 border-l-4 border-l-green-500">
            <p className="text-sm text-gray-500">今日订单数</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{todaySummary?.order_count || 0}</p>
          </div>
          <div className="card p-5 border-l-4 border-l-purple-500">
            <p className="text-sm text-gray-500">今日客单价</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">¥{todaySummary?.avg_order_value.toFixed(2) || '0.00'}</p>
          </div>
          <div className="card p-5 border-l-4 border-l-orange-500">
            <p className="text-sm text-gray-500">今日复购率</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{((todaySummary?.repeat_rate || 0) * 100).toFixed(1)}%</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card p-5">
            <p className="text-sm text-gray-500">{range}天总销售额</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">¥{summary?.total_sales.toLocaleString() || '0'}</p>
          </div>
          <div className="card p-5">
            <p className="text-sm text-gray-500">{range}天订单总数</p>
            <p className="text-2xl font-bold text-green-600 mt-1">{summary?.order_count || 0}</p>
          </div>
          <div className="card p-5">
            <p className="text-sm text-gray-500">{range}天平均客单价</p>
            <p className="text-2xl font-bold text-purple-600 mt-1">¥{summary?.avg_order_value.toFixed(2) || '0.00'}</p>
          </div>
          <div className="card p-5">
            <p className="text-sm text-gray-500">{range}天客户复购率</p>
            <p className="text-2xl font-bold text-orange-600 mt-1">{((summary?.repeat_rate || 0) * 100).toFixed(1)}%</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-4">销售趋势</h3>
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
            <h3 className="font-semibold text-gray-900 mb-4">订单量趋势</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="order_count" fill="#10b981" name="订单数" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4">数据明细</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-500">
                  <th className="pb-3 font-medium">日期</th>
                  <th className="pb-3 font-medium">销售额</th>
                  <th className="pb-3 font-medium">订单数</th>
                </tr>
              </thead>
              <tbody>
                {trend.slice().reverse().map((t, idx) => (
                  <tr key={idx} className="border-b border-gray-100">
                    <td className="py-3">{t.period}</td>
                    <td className="py-3 font-semibold text-primary-600">¥{t.total_sales.toLocaleString()}</td>
                    <td className="py-3">{t.order_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
}
