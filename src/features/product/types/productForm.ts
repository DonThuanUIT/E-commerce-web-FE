/** Editable image reference; local IDs keep inputs stable during reordering. */
export interface ProductImageDraft {
  /** Browser-generated row identity, never sent to the backend. */
  id: string;
  /** URL text, preserved without trimming. */
  imageUrl: string;
  /** Whether this image is marked as primary. */
  isPrimary: boolean;
}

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
  /** Initial SKU, at most 100 characters; its price equals the base price. */
  sku: string;
  /** Ordered gallery, possibly empty. */
  images: ProductImageDraft[];
}

/** Scalar form fields available to controlled inputs. */
export type ProductFormFieldName = Exclude<keyof ProductFormValues, 'images'>;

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
  /** Field paths from the backend, with initial variant price mapped to basePrice. */
  fieldErrors: ProductFormErrors;
}
