const money = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});
const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' });

export const formatOrderAmount = (amount: number) => money.format(amount);
export const formatOrderDate = (value: string) => date.format(new Date(value));
