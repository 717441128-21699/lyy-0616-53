import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { storeApi } from '../services/stores';

export default function Apply() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [form, setForm] = useState({
    name: '',
    address: '',
    business_hours: '',
    manager_name: '',
    manager_phone: '',
    region: '',
    apply_reason: '',
    username: '',
    password: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await storeApi.apply(form);
      setSuccess(true);
    } catch (err: any) {
      setError(err.response?.data?.error || '提交失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center p-4">
        <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">✅</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">申请提交成功</h1>
          <p className="text-gray-600 mb-6">
            您的加盟申请已提交，请等待总部审核。审核通过后，我们会使用您填写的账号开通门店运营后台。
          </p>
          <Link to="/login" className="btn btn-primary inline-block">
            返回登录
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-500 to-primary-700 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">🏪</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">门店加盟申请</h1>
            <p className="text-gray-500 mt-2">请填写以下信息提交加盟申请</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">门店名称 *</label>
                <input
                  type="text"
                  name="name"
                  className="input"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">所在区域</label>
                <select name="region" className="input" value={form.region} onChange={handleChange}>
                  <option value="">请选择区域</option>
                  <option value="华北">华北</option>
                  <option value="华东">华东</option>
                  <option value="华南">华南</option>
                  <option value="华中">华中</option>
                  <option value="西南">西南</option>
                  <option value="西北">西北</option>
                  <option value="东北">东北</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">门店地址 *</label>
              <input
                type="text"
                name="address"
                className="input"
                value={form.address}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">营业时间</label>
              <input
                type="text"
                name="business_hours"
                className="input"
                placeholder="例如：08:00-22:00"
                value={form.business_hours}
                onChange={handleChange}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">负责人姓名 *</label>
                <input
                  type="text"
                  name="manager_name"
                  className="input"
                  value={form.manager_name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">联系电话 *</label>
                <input
                  type="tel"
                  name="manager_phone"
                  className="input"
                  value={form.manager_phone}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">申请理由</label>
              <textarea
                name="apply_reason"
                className="input min-h-[80px]"
                value={form.apply_reason}
                onChange={handleChange}
              />
            </div>

            <div className="border-t pt-5">
              <h3 className="font-medium text-gray-900 mb-4">登录账号设置</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">登录账号 *</label>
                  <input
                    type="text"
                    name="username"
                    className="input"
                    value={form.username}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">登录密码 *</label>
                  <input
                    type="password"
                    name="password"
                    className="input"
                    value={form.password}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={loading} className="flex-1 btn btn-primary py-3">
                {loading ? '提交中...' : '提交申请'}
              </button>
              <Link to="/login" className="flex-1 btn btn-secondary py-3 text-center">
                返回登录
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
