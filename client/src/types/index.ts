export interface User {
  id: number;
  username: string;
  role: 'hq' | 'store';
  store_id?: number;
}

export interface Store {
  id: number;
  name: string;
  address: string;
  business_hours: string;
  manager_name: string;
  manager_phone: string;
  region: string;
  status: 'pending' | 'active' | 'rejected' | 'closed';
  apply_reason: string;
  created_at: string;
  approved_at: string;
}

export interface Product {
  id: number;
  name: string;
  category: string;
  base_price: number;
  unit: string;
  description: string;
  max_discount_rate: number;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
  custom_price?: number | null;
  discount_active?: number;
  stock_quantity?: number;
  warning_threshold?: number;
}

export interface Order {
  id: number;
  store_id: number;
  store_name?: string;
  order_no: string;
  customer_phone: string;
  total_amount: number;
  status: 'pending' | 'completed' | 'cancelled';
  created_at: string;
  items?: OrderItem[];
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface Inventory {
  id: number;
  store_id: number;
  store_name?: string;
  product_id: number;
  product_name: string;
  category: string;
  unit: string;
  quantity: number;
  warning_threshold: number;
  updated_at: string;
  base_price?: number;
}

export interface TransferRequest {
  id: number;
  from_store_id: number;
  from_store_name: string;
  to_store_id: number | null;
  to_store_name: string | null;
  product_id: number;
  product_name: string;
  unit: string;
  quantity: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  approver_id: number | null;
  created_at: string;
  approved_at: string | null;
  completed_at: string | null;
}

export interface Announcement {
  id: number;
  title: string;
  content: string;
  target_type: 'all' | 'specified';
  created_by: number;
  creator_name: string;
  created_at: string;
  is_read?: number;
  read_at?: string;
  targets?: Array<{
    id: number;
    store_id: number;
    store_name: string;
    is_read: number;
    read_at: string;
  }>;
}

export interface AnalyticsOverview {
  total_orders: number;
  total_sales: number;
  avg_order_value: number;
  active_store_count: number;
  active_product_count: number;
  pending_applications: number;
  pending_transfers: number;
}

export interface StoreStats {
  id: number;
  name: string;
  region: string;
  order_count: number;
  total_sales: number;
  avg_order_value: number;
  repeat_rate: number;
  unique_customers: number;
}

export interface SalesTrend {
  period: string;
  order_count: number;
  total_sales: number;
  avg_order_value?: number;
}

export interface RegionSummary {
  region: string;
  store_count: number;
  order_count: number;
  total_sales: number;
  avg_order_value: number;
}

export interface TopProduct {
  product_id: number;
  product_name: string;
  category: string;
  total_quantity: number;
  total_sales: number;
}

export interface StoreSummary {
  order_count: number;
  total_sales: number;
  avg_order_value: number;
  repeat_rate: number;
  unique_customers: number;
}
