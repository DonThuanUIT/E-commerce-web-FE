/** Storefront tag colour of a return status; the label comes from `getReturnStatusMeta`. */
export function returnStatusTag(status: string): string {
  const tone = {
    COMPLETED: 'shop-tag-ok',
    REJECTED: 'shop-tag-alert',
    CANCELLED: 'shop-tag-mute',
  }[status.toUpperCase()];
  return `shop-tag ${tone ?? ''}`;
}
