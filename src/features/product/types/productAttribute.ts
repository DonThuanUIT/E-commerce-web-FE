/** Lookup group consumed by selectors and attribute ownership validation. */
export interface ProductAttributeOption {
  /** Existing backend attribute UUID. */
  id: string;
  /** Human-readable attribute name, such as Kích cỡ or Màu sắc. */
  name: string;
  /** Values belonging exclusively to this attribute. */
  values: {
    /** Existing backend attribute-value UUID. */
    id: string;
    /** Visible size or color name. */
    label: string;
  }[];
}
