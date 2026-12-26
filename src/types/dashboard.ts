import type { LucideIcon } from "lucide-react";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface DashboardUser {
  name: string;
  email: string;
  image?: string | null;
}

export interface DashboardRoleMeta {
  title: string;
  subtitle: string;
  homePath: string;
}

export interface RecentCustomerOrder {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  createdAt: string;
}

export interface AdminDashboardOverview {
  totalCustomers: number;
  totalStoreManagers: number;
  totalStores: number;
  totalProducts: number;
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  totalRevenue: number;
  charts: DashboardChartSeriesPanel[];
}

export interface StoreManagerDashboardOverview {
  totalProducts: number;
  availableProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  totalSales: number;
  charts: DashboardChartSeriesPanel[];
}

export interface CustomerDashboardOverview {
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  recentOrders: RecentCustomerOrder[];
  charts: DashboardChartSeriesPanel[];
}

export interface DashboardChartPoint {
  label: string;
  value: number;
}

export interface DashboardChartPanel {
  title: string;
  description?: string;
  data?: DashboardChartPoint[];
}

export interface DashboardChartSeriesPanel extends DashboardChartPanel {
  description: string;
  data: DashboardChartPoint[];
}
