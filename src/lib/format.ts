const nprFormatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

export function formatNPR(amount: number) {
  return `Rs. ${nprFormatter.format(amount)}`;
}

export function discountPercent(price: number, original?: number) {
  if (!original || original <= price) return 0;
  return Math.round(((original - price) / original) * 100);
}
