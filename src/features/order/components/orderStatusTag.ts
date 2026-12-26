/** Storefront tag colour of an order or payment status; the text comes from `statusLabel`. */
export function orderStatusTag(code: string | undefined): string {
  const tone = {
    DELIVERED: 'shop-tag-ok',
    COMPLETED: 'shop-tag-ok',
    PAID: 'shop-tag-ok',
    CANCELLED: 'shop-tag-alert',
    UNPAID: 'shop-tag-mute',
  }[code?.toUpperCase() ?? ''];
  return `shop-tag ${tone ?? ''}`;
}
