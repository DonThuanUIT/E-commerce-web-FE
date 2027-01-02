import type { ProductAttributeDetail, ProductImageDetail } from './product';

/** Attribute/value identifiers whose ownership is validated by the backend. */
export interface AttributeValueRef {
  /** Attribute UUID; must occur at most once within a variant. */
  attributeId: string;
  /** UUID of a value belonging to attributeId; returned as valueId in responses. */
  attributeValueId: string;
}

/** Gallery reference; the API neither uploads nor fetches the supplied URL. */
export interface ImageInput {
  /** Required non-blank URL text, sent without trimming or normalization. */
  imageUrl: string;
  /** Signed integer ordering value; omitted or null defaults to zero on the server. */
  displayOrder?: number | null;
  /** Primary-image flag; omitted or null defaults to false on the server. */
  isPrimary?: boolean | null;
}

/** New active SKU; inventory is initialized to zero by the backend. */
export interface VariantInput {
  /** Required non-blank, globally unique SKU, at most 100 characters. */
  sku: string;
  /** Non-negative whole VND; callers must use a JavaScript safe integer. */
  price: number;
  /** Optional signed whole VND; no minimum or relative-price rule in the API. */
  compareAtPrice?: number | null;
  /** Optional URL text; null and blank values are preserved by the backend. */
  imageUrl?: string | null;
  /** Required references, possibly empty; null items and repeated attributes are invalid. */
  attributes: AttributeValueRef[];
}

/**
 * Creates a DRAFT product without normalizing user strings or uploading images.
 * Java Long monetary values are represented as numbers; forms must restrict them
 * to safe integers to avoid precision loss during JSON serialization.
 */
export interface CreateProductCommand {
  /** UUID of an existing, non-deleted category; it may be inactive. */
  categoryId: string;
  /** Non-blank name, at most 255 characters, preserved as supplied. */
  name: string;
  /** Non-blank, globally unique slug, at most 255 characters. */
  slug: string;
  /** Optional free-form description, including null. */
  description?: string | null;
  /** Optional material description, at most 255 characters. */
  material?: string | null;
  /** Non-negative whole VND; callers must use a JavaScript safe integer. */
  basePrice: number;
  /** Optional UUID of an existing size chart; omitted or null means no chart. */
  sizeChartId?: string | null;
  /** Required gallery array, possibly empty; null items are invalid. */
  images: ImageInput[];
  /** At least one variant; null items are invalid. */
  variants: VariantInput[];
}

/** Saved admin SKU without the inventory fields of the public detail response. */
export interface ProductAdminVariantDetail {
  /** Persisted variant UUID. */
  id: string;
  /** Saved SKU, preserved as supplied. */
  sku: string;
  /** Selling price in whole VND. */
  price: number;
  /** Optional comparison price in whole VND. */
  compareAtPrice: number | null;
  /** Optional image URL text. */
  imageUrl: string | null;
  /** Whether this SKU is active; creation initializes it to true. */
  isActive: boolean;
  /** Resolved values using valueId rather than the request's attributeValueId. */
  attributes: ProductAttributeDetail[];
}

/** Saved product returned by create/publish, including non-public DRAFT products. */
export interface ProductAdminDetail {
  /** Persisted product UUID. */
  id: string;
  /** Saved display name. */
  name: string;
  /** Saved public URL slug. */
  slug: string;
  /** Optional description, returned as null when absent. */
  description: string | null;
  /** Optional material, returned as null when absent. */
  material: string | null;
  /** Reference price in whole VND. */
  basePrice: number;
  /** Backend status: 1 ACTIVE, 2 DRAFT, 3 ARCHIVED, 4 OUT_OF_STOCK. */
  status: 1 | 2 | 3 | 4;
  /** Associated category UUID. */
  categoryId: string;
  /** Associated size chart UUID, or null when not assigned. */
  sizeChartId: string | null;
  /** Persisted gallery, possibly empty. */
  images: ProductImageDetail[];
  /** Persisted SKUs and their resolved attribute values. */
  variants: ProductAdminVariantDetail[];
}

/** Product row in the staff catalog, whatever its status. */
export interface ProductAdminSummary extends Pick<
  ProductAdminDetail,
  'id' | 'name' | 'slug' | 'status' | 'sizeChartId'
> {
  /** Name of the assigned size chart, or null when there is none. */
  sizeChartName: string | null;
  /** Primary image URL for admin thumbnail display. */
  primaryImageUrl?: string | null;
  /** Assigned category ID. */
  categoryId?: string | null;
  /** Assigned category display name. */
  categoryName?: string | null;
  /** Base price in whole VND. */
  basePrice?: number;
  /** Total configured variant count. */
  variantCount?: number;
  /** ISO creation timestamp. */
  createdAt?: string | null;
  /** ISO last-update timestamp. */
  updatedAt?: string | null;
}

/** Staff catalog search; every value affects the response and the cache key. */
export interface ProductAdminQueryParams {
  /** Part of a name, slug or variant SKU; omitted to list every product. */
  keyword?: string;
  /** Optional category UUID (matches the category and all its descendants). */
  categoryId?: string;
  /** Optional status filter: 1 ACTIVE, 2 DRAFT, 3 ARCHIVED, 4 OUT_OF_STOCK. */
  status?: 1 | 2 | 3 | 4;
  /** Optional ISO start timestamp for createdAt filter. */
  createdFrom?: string;
  /** Optional ISO end timestamp for createdAt filter. */
  createdTo?: string;
  /** Optional sort spec (e.g. `createdAt,desc`, `basePrice,asc`, `name,asc`). */
  sort?: string;
  /** Zero-based page index. */
  page: number;
  /** Page capacity, from 1 to 100. */
  size: number;
}

/** Variant patch submitted when editing an existing product. */
export interface VariantUpdateInput {
  id: string;
  price: number;
  compareAtPrice?: number | null;
  active: boolean;
  imageUrl?: string | null;
}

/** Updates an existing product's core fields, images, and variants. */
export interface UpdateProductCommand {
  name: string;
  slug: string;
  description?: string | null;
  material?: string | null;
  basePrice: number;
  categoryId: string;
  sizeChartId?: string | null;
  variants?: VariantUpdateInput[];
  images?: ImageInput[];
  newVariants?: VariantInput[];
}

/** Changes an existing product's status: 1 ACTIVE, 2 DRAFT, 3 ARCHIVED. */
export interface UpdateProductStatusCommand {
  status: 1 | 2 | 3;
}
