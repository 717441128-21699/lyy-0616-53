import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ReactNode, useEffect, useState } from 'react';
import { announcementApi } from '../services/announcements';

interface LayoutProps {
  role: 'hq' | 'store';
  children: ReactNode;
}

const hqMenu = [
  { path: '/hq', label: '工作台', icon: '📊' },
  { path: '/hq/stores', label: '门店管理', icon: '🏪' },
  { path: '/hq/applications', label: '加盟审核', icon: '✅' },
  { path: '/hq/products', label: '商品管理', icon: '📦' },
  { path: '/hq/analytics', label: '数据分析', icon: '📈' },
  { path: '/hq/transfers', label: '调拨审批', icon: '🔄' },
  { path: '/hq/announcements', label: '通知公告', icon: '📢' },
];

const storeMenu = [
  { path: '/store', label: '工作台', icon: '📊' },
  { path: '/store/orders', label: '订单管理', icon: '🧾' },
  { path: '/store/inventory', label: '库存管理', icon: '📦' },
  { path: '/store/products', label: '商品价格', icon: '💰' },
  { path: '/store/analytics', label: '营业数据', icon: '📈' },
  { path: '/store/transfers', label: '库存调拨', icon: '🔄' },
  { path: '/store/announcements', label: '通知公告', icon: '📢' },
];

export default function Layout({ role, children }: LayoutProps) {
  const { user, store, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (role === 'store') {
      announcementApi.getUnreadCount().then(res => setUnreadCount(res.count)).catch(() => {});
    }
  }, [role]);

  const menu = role === 'hq' ? hqMenu : storeMenu;
  const title = role === 'hq' ? '总部管理后台' : '门店运营后台';

  return (
    <div className="flex h-screen bg-gray-50">
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="h-16 flex items-center justify-center border-b border-gray-200">
          <h1 className="text-xl font-bold text-primary-700">{title}</h1>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {menu.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path.endsWith(role === 'hq' ? '/hq' : '/store')}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors relative ${
                  isActive
                    ? 'bg-primary-50 text-primary-700 font-medium'
                    : 'text-gray-600 hover:bg-gray-50'
                }`
              }
            >
              <span className="text-lg">{item.icon}</span>
              <span>{item.label}</span>
              {item.path.includes('announcements') && unreadCount > 0 && (
                <span className="absolute right-4 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
              <span className="text-primary-700 font-medium">{user?.username?.[0]?.toUpperCase()}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{user?.username}</p>
              <p className="text-xs text-gray-500 truncate">
                {role === 'hq' ? '总部管理员' : store?.name}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="w-full btn btn-secondary text-sm"
          >
            退出登录
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto">
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
