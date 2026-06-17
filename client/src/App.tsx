import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Apply from './pages/Apply';
import HQDashboard from './pages/hq/Dashboard';
import HQStores from './pages/hq/Stores';
import HQStoreApplications from './pages/hq/StoreApplications';
import HQProducts from './pages/hq/Products';
import HQAnalytics from './pages/hq/Analytics';
import HQTransfers from './pages/hq/Transfers';
import HQAnnouncements from './pages/hq/Announcements';
import StoreDashboard from './pages/store/Dashboard';
import StoreOrders from './pages/store/Orders';
import StoreInventory from './pages/store/Inventory';
import StoreProducts from './pages/store/Products';
import StoreAnalytics from './pages/store/Analytics';
import StoreTransfers from './pages/store/Transfers';
import StoreAnnouncements from './pages/store/Announcements';

function ProtectedRoute({ children, requireRole }: { children: JSX.Element; requireRole?: 'hq' | 'store' }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requireRole && user.role !== requireRole) {
    if (user.role === 'hq') {
      return <Navigate to="/hq" replace />;
    }
    return <Navigate to="/store" replace />;
  }

  return children;
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/apply" element={<Apply />} />
      <Route path="/" element={<Navigate to="/login" replace />} />

      <Route path="/hq" element={<ProtectedRoute requireRole="hq"><HQDashboard /></ProtectedRoute>} />
      <Route path="/hq/stores" element={<ProtectedRoute requireRole="hq"><HQStores /></ProtectedRoute>} />
      <Route path="/hq/applications" element={<ProtectedRoute requireRole="hq"><HQStoreApplications /></ProtectedRoute>} />
      <Route path="/hq/products" element={<ProtectedRoute requireRole="hq"><HQProducts /></ProtectedRoute>} />
      <Route path="/hq/analytics" element={<ProtectedRoute requireRole="hq"><HQAnalytics /></ProtectedRoute>} />
      <Route path="/hq/transfers" element={<ProtectedRoute requireRole="hq"><HQTransfers /></ProtectedRoute>} />
      <Route path="/hq/announcements" element={<ProtectedRoute requireRole="hq"><HQAnnouncements /></ProtectedRoute>} />

      <Route path="/store" element={<ProtectedRoute requireRole="store"><StoreDashboard /></ProtectedRoute>} />
      <Route path="/store/orders" element={<ProtectedRoute requireRole="store"><StoreOrders /></ProtectedRoute>} />
      <Route path="/store/inventory" element={<ProtectedRoute requireRole="store"><StoreInventory /></ProtectedRoute>} />
      <Route path="/store/products" element={<ProtectedRoute requireRole="store"><StoreProducts /></ProtectedRoute>} />
      <Route path="/store/analytics" element={<ProtectedRoute requireRole="store"><StoreAnalytics /></ProtectedRoute>} />
      <Route path="/store/transfers" element={<ProtectedRoute requireRole="store"><StoreTransfers /></ProtectedRoute>} />
      <Route path="/store/announcements" element={<ProtectedRoute requireRole="store"><StoreAnnouncements /></ProtectedRoute>} />
    </Routes>
  );
}

export default App;
