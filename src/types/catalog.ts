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
  regularPrice: number;
  discountedPrice?: number;
  unit: string;
  stockQuantity: number;
  store: ProductStoreSummary | null;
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
