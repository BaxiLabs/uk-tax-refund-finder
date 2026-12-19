export const PRODUCT_TAX_PACK = 'tax_pack_2026_27' as const;
export const PRODUCT_ANNUAL_PASS = 'annual_tax_pass' as const;
export const ENTITLEMENT_CLAIM_PACK = 'claim_pack' as const;

export type ProductId = typeof PRODUCT_TAX_PACK | typeof PRODUCT_ANNUAL_PASS;

export interface StoreProduct {
  id: ProductId;
  title: string;
  priceLabel: string;
  periodLabel: string;
  description: string;
  renewalTerms: string;
}

export const STORE_PRODUCTS: StoreProduct[] = [
  {
    id: PRODUCT_TAX_PACK,
    title: '2026/27 Tax Pack',
    priceLabel: '£14.99',
    periodLabel: 'one-time',
    description:
      'Unlock this year’s full calculation breakdown, GOV.UK figures, and claim checklist.',
    renewalTerms: 'One-time purchase. No subscription and no automatic renewal.',
  },
  {
    id: PRODUCT_ANNUAL_PASS,
    title: 'Annual Tax Pass',
    priceLabel: '£19.99',
    periodLabel: 'per year',
    description:
      'Unlock the claim pack for this tax year and keep access while the pass is active.',
    renewalTerms:
      '£19.99 per year. Renews automatically unless cancelled at least 24 hours before the end of the current period. Manage or cancel in your App Store or Google Play account.',
  },
];

export function isUnlockingProduct(productId: string): productId is ProductId {
  return productId === PRODUCT_TAX_PACK || productId === PRODUCT_ANNUAL_PASS;
}

export function productById(productId: string): StoreProduct | undefined {
  return STORE_PRODUCTS.find((product) => product.id === productId);
}
