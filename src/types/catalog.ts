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
