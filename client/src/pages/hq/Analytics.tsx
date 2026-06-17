import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { analyticsApi } from '../../services/analytics';
import { storeApi } from '../../services/stores';
import { StoreStats, SalesTrend, RegionSummary, TopProduct } from '../../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import dayjs from 'dayjs';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function HQAnalytics() {
  const [dimension, setDimension] = useState<'day' | 'week' | 'month'>('day');
  const [region, setRegion] = useState<string>('');
  const [regions, setRegions] = useState<string[]>([]);
  const [range, setRange] = useState<number>(30);
  const [trend, setTrend] = useState<SalesTrend[]>([]);
  const [storeStats, setStoreStats] = useState<StoreStats[]>([]);
  const [regionSummary, setRegionSummary] = useState<RegionSummary[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);

  useEffect(() => {
    storeApi.getRegions().then(setRegions);
  }, []);

  useEffect(() => {
    const startDate = dayjs().subtract(range, 'day').format('YYYY-MM-DD');
    const endDate = dayjs().format('YYYY-MM-DD');
    const params = { start_date: startDate, end_date: endDate };

    analyticsApi.getSalesTrend({ dimension, region: region || undefined, ...params }).then(setTrend);
    analyticsApi.getStoreComparison({ region: region || undefined, ...params }).then(setStoreStats);
    analyticsApi.getRegionSummary(params).then(setRegionSummary);
    analyticsApi.getTopProducts({ limit: 8, ...params }).then(setTopProducts);
  }, [dimension, region, range]);

  return (
    <Layout role="hq">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">数据分析</h1>

        <div className="card p-4 flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-sm text-gray-600 mb-1">时间范围</label>
            <select className="input" value={range} onChange={e => setRange(parseInt(e.target.value))}>
              <option value={7}>近7天</option>
              <option value={30}>近30天</option>
              <option value={90}>近90天</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">维度</label>
            <select className="input" value={dimension} onChange={e => setDimension(e.target.value as any)}>
              <option value="day">按日</option>
              <option value="week">按周</option>
              <option value="month">按月</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">区域筛选</label>
            <select className="input" value={region} onChange={e => setRegion(e.target.value)}>
              <option value="">全部区域</option>
              {regions.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4">销售趋势</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="total_sales" stroke="#3b82f6" strokeWidth={2} name="销售额(元)" dot={false} />
                <Line yAxisId="right" type="monotone" dataKey="order_count" stroke="#10b981" strokeWidth={2} name="订单数" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-4">区域销售分布</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={regionSummary}
                    dataKey="total_sales"
                    nameKey="region"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label={(e) => `${e.region}: ¥${e.total_sales.toLocaleString()}`}
                  >
                    {regionSummary.map((_, idx) => (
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
            <h3 className="font-semibold text-gray-900 mb-4">热销商品排行</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topProducts} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="product_name" type="category" tick={{ fontSize: 11 }} width={100} />
                  <Tooltip formatter={(value: number) => `¥${value.toLocaleString()}`} />
                  <Bar dataKey="total_sales" fill="#8b5cf6" name="销售额" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4">门店运营对比</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-500">
                  <th className="pb-3 font-medium">门店</th>
                  <th className="pb-3 font-medium">区域</th>
                  <th className="pb-3 font-medium">销售额</th>
                  <th className="pb-3 font-medium">订单数</th>
                  <th className="pb-3 font-medium">客单价</th>
                  <th className="pb-3 font-medium">复购率</th>
                  <th className="pb-3 font-medium">独立客户数</th>
                </tr>
              </thead>
              <tbody>
                {storeStats.map((s, idx) => (
                  <tr key={idx} className="border-b border-gray-100">
                    <td className="py-3 font-medium text-gray-900">{s.name}</td>
                    <td className="py-3">{s.region || '-'}</td>
                    <td className="py-3 font-semibold text-primary-600">¥{s.total_sales.toLocaleString()}</td>
                    <td className="py-3">{s.order_count}</td>
                    <td className="py-3">¥{s.avg_order_value.toFixed(2)}</td>
                    <td className="py-3">
                      <span className="badge bg-green-100 text-green-700">
                        {(s.repeat_rate * 100).toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-3">{s.unique_customers}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4">门店雷达图（核心指标对比）</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={storeStats.slice(0, 6).map(s => ({
                name: s.name,
                销售额: Math.round(s.total_sales / (Math.max(...storeStats.map(x => x.total_sales)) || 1) * 100),
                订单数: Math.round(s.order_count / (Math.max(...storeStats.map(x => x.order_count)) || 1) * 100),
                客单价: Math.round(s.avg_order_value / (Math.max(...storeStats.map(x => x.avg_order_value)) || 1) * 100),
                复购率: Math.round(s.repeat_rate * 100),
                用户数: Math.round(s.unique_customers / (Math.max(...storeStats.map(x => x.unique_customers)) || 1) * 100),
              }))}>
                <PolarGrid stroke="#e5e7eb" />
                <PolarAngleAxis dataKey="name" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} />
                <Radar name="销售额" dataKey="销售额" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
                <Radar name="订单数" dataKey="订单数" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                <Radar name="客单价" dataKey="客单价" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.3} />
                <Radar name="复购率" dataKey="复购率" stroke="#ef4444" fill="#ef4444" fillOpacity={0.3} />
                <Radar name="用户数" dataKey="用户数" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.3} />
                <Legend />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </Layout>
  );
}
