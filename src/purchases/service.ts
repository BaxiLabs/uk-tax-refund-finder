import { Platform } from 'react-native';
import type { KeyValueStore } from '../storage/kv';
import {
  loadAppState,
  saveMockPurchases,
  saveUnlockState,
  type UnlockState,
} from '../storage/appState';
import {
  apiKeyForPlatform,
  readPublicRevenueCatKeys,
  shouldUseMockPurchases,
} from './config';
import {
  applyMockPurchase,
  entitlementFromProductIds,
  restoreMockPurchases,
  unlockStateFromSnapshot,
  type EntitlementSnapshot,
} from './entitlements';
import { isUnlockingProduct, type ProductId } from './products';

export interface PurchaseResult {
  ok: boolean;
  cancelled?: boolean;
  error?: string;
  entitlement: EntitlementSnapshot;
  unlock: UnlockState;
}

function environment() {
  const keys = readPublicRevenueCatKeys();
  return {
    platform: Platform.OS,
    ...keys,
  };
}

export function isMockPurchaseMode(): boolean {
  return shouldUseMockPurchases(environment());
}

async function persistUnlock(
  store: KeyValueStore,
  entitlement: EntitlementSnapshot,
): Promise<UnlockState> {
  const unlock = unlockStateFromSnapshot(entitlement);
  await saveUnlockState(store, unlock);
  return unlock;
}

async function loadMockEntitlement(
  store: KeyValueStore,
): Promise<EntitlementSnapshot> {
  const state = await loadAppState(store);
  return restoreMockPurchases(state.mockPurchases.productIds);
}

async function configureRevenueCat(): Promise<typeof import('react-native-purchases').default | null> {
  const env = environment();
  const apiKey = apiKeyForPlatform(env);
  if (!apiKey) {
    return null;
  }
  try {
    const Purchases = (await import('react-native-purchases')).default;
    Purchases.configure({ apiKey });
    return Purchases;
  } catch {
    return null;
  }
}

function productIdsFromCustomerInfo(info: {
  entitlements?: { active?: Record<string, { productIdentifier?: string }> };
  allPurchasedProductIdentifiers?: string[];
}): string[] {
  const fromEntitlements = Object.values(info.entitlements?.active ?? {})
    .map((entry) => entry.productIdentifier)
    .filter((value): value is string => Boolean(value));
  const purchased = info.allPurchasedProductIdentifiers ?? [];
  return [...new Set([...fromEntitlements, ...purchased])];
}

export async function getEntitlement(
  store: KeyValueStore,
): Promise<EntitlementSnapshot> {
  if (isMockPurchaseMode()) {
    return loadMockEntitlement(store);
  }

  const Purchases = await configureRevenueCat();
  if (!Purchases) {
    return loadMockEntitlement(store);
  }

  try {
    const info = await Purchases.getCustomerInfo();
    return entitlementFromProductIds(
      productIdsFromCustomerInfo(info),
      'revenuecat',
    );
  } catch {
    const state = await loadAppState(store);
    if (state.unlock.unlocked) {
      return {
        unlocked: true,
        activeProductIds: state.unlock.productId ? [state.unlock.productId] : [],
        source: state.unlock.source ?? 'revenuecat',
      };
    }
    return { unlocked: false, activeProductIds: [], source: 'none' };
  }
}

export async function purchaseProduct(
  store: KeyValueStore,
  productId: ProductId,
): Promise<PurchaseResult> {
  if (!isUnlockingProduct(productId)) {
    const entitlement = await getEntitlement(store);
    return {
      ok: false,
      error: 'Unknown product',
      entitlement,
      unlock: unlockStateFromSnapshot(entitlement),
    };
  }

  if (isMockPurchaseMode()) {
    const state = await loadAppState(store);
    const productIds = applyMockPurchase(state.mockPurchases.productIds, productId);
    await saveMockPurchases(store, { productIds });
    const entitlement = restoreMockPurchases(productIds);
    const unlock = await persistUnlock(store, entitlement);
    return { ok: true, entitlement, unlock };
  }

  const Purchases = await configureRevenueCat();
  if (!Purchases) {
    const state = await loadAppState(store);
    const productIds = applyMockPurchase(state.mockPurchases.productIds, productId);
    await saveMockPurchases(store, { productIds });
    const entitlement = restoreMockPurchases(productIds);
    const unlock = await persistUnlock(store, entitlement);
    return { ok: true, entitlement, unlock };
  }

  try {
    const products = await Purchases.getProducts([productId]);
    const product = products[0];
    if (!product) {
      const entitlement = await getEntitlement(store);
      return {
        ok: false,
        error: 'This product is not available from the store yet.',
        entitlement,
        unlock: unlockStateFromSnapshot(entitlement),
      };
    }
    const { customerInfo } = await Purchases.purchaseStoreProduct(product);
    const entitlement = entitlementFromProductIds(
      productIdsFromCustomerInfo(customerInfo),
      'revenuecat',
    );
    const unlock = await persistUnlock(store, entitlement);
    return { ok: entitlement.unlocked, entitlement, unlock };
  } catch (error) {
    const cancelled =
      typeof error === 'object' &&
      error !== null &&
      'userCancelled' in error &&
      Boolean((error as { userCancelled?: boolean }).userCancelled);
    const entitlement = await getEntitlement(store);
    return {
      ok: false,
      cancelled,
      error: cancelled ? undefined : 'The purchase could not be completed.',
      entitlement,
      unlock: unlockStateFromSnapshot(entitlement),
    };
  }
}

export async function restorePurchases(
  store: KeyValueStore,
): Promise<PurchaseResult> {
  if (isMockPurchaseMode()) {
    const entitlement = await loadMockEntitlement(store);
    const unlock = await persistUnlock(store, entitlement);
    return {
      ok: entitlement.unlocked,
      error: entitlement.unlocked
        ? undefined
        : 'No preview purchase was found on this device.',
      entitlement,
      unlock,
    };
  }

  const Purchases = await configureRevenueCat();
  if (!Purchases) {
    const entitlement = await loadMockEntitlement(store);
    const unlock = await persistUnlock(store, entitlement);
    return { ok: entitlement.unlocked, entitlement, unlock };
  }

  try {
    const info = await Purchases.restorePurchases();
    const entitlement = entitlementFromProductIds(
      productIdsFromCustomerInfo(info),
      'revenuecat',
    );
    const unlock = await persistUnlock(store, entitlement);
    return {
      ok: entitlement.unlocked,
      error: entitlement.unlocked
        ? undefined
        : 'No previous purchase was found for this store account.',
      entitlement,
      unlock,
    };
  } catch {
    const entitlement = await getEntitlement(store);
    return {
      ok: false,
      error: 'Purchases could not be restored right now.',
      entitlement,
      unlock: unlockStateFromSnapshot(entitlement),
    };
  }
}

export async function resetMockPurchases(store: KeyValueStore): Promise<void> {
  await saveMockPurchases(store, { productIds: [] });
  await saveUnlockState(store, { unlocked: false });
}
