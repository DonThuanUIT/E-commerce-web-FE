import type { AttributeValueRef } from './productAdmin';

/** Editable image reference; local IDs keep inputs stable during reordering. */
export interface ProductImageDraft {
  /** Browser-generated row identity, never sent to the backend. */
  id: string;
  /** URL text, preserved without trimming. */
  imageUrl: string;
  /** Whether this image is marked as primary. */
  isPrimary: boolean;
}

/** Editable SKU row; prices stay textual until validation and serialization. */
export interface ProductVariantDraft {
  /** Stable browser identity, excluded from the payload. */
  id: string;
  /** Required, unique SKU text preserved without trimming. */
  sku: string;
  /** Required non-negative whole VND. */
  price: string;
  /** Optional signed whole VND; empty means omitted. */
  compareAtPrice: string;
  /** Optional image URL text, preserved as entered. */
  imageUrl: string;
  /** At most one value per attribute, verified against the lookup source. */
  attributes: AttributeValueRef[];
}

/** Scalar inputs editable within one variant row. */
export type ProductVariantFieldName = Exclude<
  keyof ProductVariantDraft,
  'id' | 'attributes'
>;

/** Unsaved product fields; prices remain text until validated for serialization. */
export interface ProductFormValues {
  /** Required product name, at most 255 characters. */
  name: string;
  /** Editable suggested slug, at most 255 characters. */
  slug: string;
  /** Optional free-form description. */
  description: string;
  /** Optional material, at most 255 characters. */
  material: string;
  /** Whole VND digits or Vietnamese thousands grouping, such as 299.000. */
  basePrice: string;
  /** Selected category UUID; empty until explicitly chosen. */
  categoryId: string;
  /** Optional size chart UUID; empty means no chart is assigned. */
  sizeChartId: string;
  /** Independently priced SKUs; at least one row is required on submission. */
  variants: ProductVariantDraft[];
  /** Ordered gallery, possibly empty. */
  images: ProductImageDraft[];
}

/** Scalar form fields available to controlled inputs. */
export type ProductFormFieldName = Exclude<
  keyof ProductFormValues,
  'images' | 'variants'
>;

/** Inline messages keyed by backend paths, including indexed image/SKU fields. */
export type ProductFormErrors = Record<string, string>;

/** Category option with ancestry retained in its visible label. */
export interface ProductCategoryOption {
  /** Existing category UUID, including inactive categories. */
  id: string;
  /** Full breadcrumb label, with inactive status when applicable. */
  label: string;
}

/** User-facing request failure with field feedback preserved for correction. */
export interface ProductFormFailure {
  /** Banner text, independent of per-field messages. */
  message: string;
  /** Exact backend field paths; section feedback never guesses a failing row. */
  fieldErrors: ProductFormErrors;
}
