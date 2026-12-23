export interface Category {
  _id: string;
  categoryName: string;
  description: string;
  imageUrl: string;
}

export interface ProductStoreSummary {
  _id: string;
  storeName: string;
  isActive?: boolean;
  description?: string;
  address?: string;
  contactNumber?: string;
  email?: string | null;
}

export interface Product {
  _id: string;
  productName: string;
  description: string;
  imageUrl: string;
  categoryId: string;
  storeId: string;
  storeManagerId?: string;
  regularPrice: number;
  discountedPrice?: number;
  unit: string;
  stockQuantity: number;
  store: ProductStoreSummary | null;
  category: Category | null;
}

export type ProductAvailability = "in_stock" | "out_of_stock";

export type ProductSort = "newest" | "price_asc" | "price_desc";

export interface ProductListPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ProductListResult {
  products: Product[];
  pagination: ProductListPagination;
}

/**
 * Payload for POST /api/products. The backend determines the store from
 * the authenticated STORE_MANAGER session, so storeId is never sent.
 */
export interface CreateProductInput {
  productName: string;
  description: string;
  imageUrl: string;
  categoryId: string;
  regularPrice: number;
  discountedPrice?: number;
  unit: string;
  stockQuantity: number;
}

export interface CreateCategoryInput {
  categoryName: string;
  description: string;
  imageUrl: string;
}

export type UpdateCategoryInput = Partial<CreateCategoryInput>;

export interface StoreManagerProfile {
  _id: string;
  name: string;
  email: string;
  image: string | null;
  isActive: boolean;
}

export interface Store {
  _id: string;
  storeName: string;
  description: string;
  address: string;
  contactNumber: string;
  email: string | null;
  storeManagerId: string;
  storeManager: StoreManagerProfile | null;
  isActive: boolean;
}

export interface CreateStoreInput {
  storeName: string;
  description: string;
  address: string;
  contactNumber: string;
  email?: string;
  storeManagerId: string;
}

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export type PaymentMethod = "CASH_ON_DELIVERY" | "ONLINE_PAYMENT";

export interface OrderItem {
  productId: string;
  name: string;
  imageUrl: string;
  price: number;
  unit: string;
  quantity: number;
}

export interface OrderDeliveryInfo {
  customerName: string;
  contactNumber: string;
  address: string;
}

export interface CreateOrderInput {
  deliveryInfo: OrderDeliveryInfo;
  paymentMethod: PaymentMethod;
}

export interface PaymentInitData {
  transactionId: string;
  orderId: string;
  orderNumber: string | null;
  amount: number;
  currency: string;
  paymentStatus: "PENDING";
  gatewayPageURL: string;
}

export interface Order {
  _id: string;
  orderNumber: string;
  customerId: string;
  storeId: string;
  storeManagerId: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  totalPayable: number;
  deliveryInfo: OrderDeliveryInfo;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface OrderListResult {
  orders: Order[];
  pagination: ProductListPagination;
}

export interface Transaction {
  _id: string;
  transactionId: string;
  orderId: string;
  orderNumber: string | null;
  customerId: string;
  customerName: string | null;
  customerEmail: string | null;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  transactionTime: string;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionListResult {
  transactions: Transaction[];
  pagination: ProductListPagination;
}

export interface CartItem {
  productId: string;
  productName: string;
  imageUrl: string;
  storeId: string;
  storeName: string;
  unitPrice: number;
  unit: string;
  quantity: number;
  stockQuantity: number;
  subtotal: number;
}

export interface Cart {
  _id: string | null;
  customerId: string;
  items: CartItem[];
  totalQuantity: number;
  subtotal: number;
  createdAt: string | null;
  updatedAt: string | null;
}
