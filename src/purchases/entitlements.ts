import type { UnlockState } from '../storage/appState';
import {
  isUnlockingProduct,
  PRODUCT_ANNUAL_PASS,
  PRODUCT_TAX_PACK,
  type ProductId,
} from './products';

export interface EntitlementSnapshot {
  unlocked: boolean;
  activeProductIds: string[];
  source: 'mock' | 'revenuecat' | 'none';
}

export function entitlementFromProductIds(
  productIds: string[],
  source: 'mock' | 'revenuecat',
): EntitlementSnapshot {
  const activeProductIds = productIds.filter(isUnlockingProduct);
  return {
    unlocked: activeProductIds.length > 0,
    activeProductIds,
    source: activeProductIds.length > 0 ? source : 'none',
  };
}

export function applyMockPurchase(
  currentProductIds: string[],
  productId: string,
): string[] {
  if (!isUnlockingProduct(productId)) {
    return currentProductIds;
  }
  if (currentProductIds.includes(productId)) {
    return currentProductIds;
  }
  return [...currentProductIds, productId];
}

export function restoreMockPurchases(productIds: string[]): EntitlementSnapshot {
  return entitlementFromProductIds(productIds, 'mock');
}

export function unlockStateFromSnapshot(
  snapshot: EntitlementSnapshot,
): UnlockState {
  if (!snapshot.unlocked) {
    return { unlocked: false };
  }
  return {
    unlocked: true,
    productId: snapshot.activeProductIds[0],
    source: snapshot.source === 'none' ? undefined : snapshot.source,
    unlockedAt: new Date().toISOString(),
  };
}

export function preferredProductId(productIds: string[]): ProductId | undefined {
  if (productIds.includes(PRODUCT_ANNUAL_PASS)) {
    return PRODUCT_ANNUAL_PASS;
  }
  if (productIds.includes(PRODUCT_TAX_PACK)) {
    return PRODUCT_TAX_PACK;
  }
  return undefined;
}
