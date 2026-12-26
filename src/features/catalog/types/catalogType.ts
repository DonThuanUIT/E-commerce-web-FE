export interface CategoryTreeNode {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  children: CategoryTreeNode[];
}

export interface ProductSummary {
  id: string;
  name: string;
  slug: string;
  primaryImageUrl: string | null;
  basePrice: number;
  minPrice: number | null;
  avgRating: number | null;
  reviewCount: number;
  soldCount: number;
  /** Missing until the backend that sends them is deployed. */
  secondImageUrl?: string | null;
  attributes?: AttributeFilterOption[];
}

export interface AttributeValueOption {
  id: string;
  value: string;
  colorHex: string | null;
}

export interface AttributeFilterOption {
  id: string;
  name: string;
  values: AttributeValueOption[];
}

export interface ProductFilterOptions {
  minPrice: number | null;
  maxPrice: number | null;
  attributes: AttributeFilterOption[];
}

export type CatalogSortOption =
  | 'createdAt,desc'
  | 'price,asc'
  | 'price,desc'
  | 'soldCount,desc'
  | 'avgRating,desc';

export interface CatalogQueryParams {
  page?: number;
  size?: number;
  sort?: CatalogSortOption | string;
  minPrice?: number | null;
  maxPrice?: number | null;
  attributeValueIds?: string[];
  inStock?: boolean;
  keyword?: string;
}
