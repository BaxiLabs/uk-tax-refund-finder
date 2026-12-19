import { describe, expect, it } from 'vitest';
import { shouldUseMockPurchases } from '../src/purchases/config';
import {
  applyMockPurchase,
  entitlementFromProductIds,
  restoreMockPurchases,
  unlockStateFromSnapshot,
} from '../src/purchases/entitlements';
import {
  PRODUCT_ANNUAL_PASS,
  PRODUCT_TAX_PACK,
  STORE_PRODUCTS,
} from '../src/purchases/products';

describe('paywall products and mock entitlements', () => {
  it('lists the two claim-pack products at the required prices', () => {
    expect(STORE_PRODUCTS.map((product) => product.id)).toEqual([
      PRODUCT_TAX_PACK,
      PRODUCT_ANNUAL_PASS,
    ]);
    expect(STORE_PRODUCTS[0]?.priceLabel).toBe('£14.99');
    expect(STORE_PRODUCTS[1]?.priceLabel).toBe('£19.99');
    expect(STORE_PRODUCTS[1]?.renewalTerms).toMatch(/Renews automatically/);
  });

  it('uses mock purchases on web or when native keys are missing', () => {
    expect(
      shouldUseMockPurchases({
        platform: 'web',
        webApiKey: 'web_key',
      }),
    ).toBe(true);
    expect(shouldUseMockPurchases({ platform: 'ios' })).toBe(true);
    expect(
      shouldUseMockPurchases({
        platform: 'android',
        androidApiKey: 'goog_key',
      }),
    ).toBe(false);
  });

  it('unlocks after a mock purchase and restore', () => {
    const afterPack = applyMockPurchase([], PRODUCT_TAX_PACK);
    expect(afterPack).toEqual([PRODUCT_TAX_PACK]);
    const restored = restoreMockPurchases(afterPack);
    expect(restored.unlocked).toBe(true);
    expect(unlockStateFromSnapshot(restored).unlocked).toBe(true);

    const empty = entitlementFromProductIds([], 'mock');
    expect(empty.unlocked).toBe(false);
    expect(restoreMockPurchases([]).unlocked).toBe(false);
  });
});
