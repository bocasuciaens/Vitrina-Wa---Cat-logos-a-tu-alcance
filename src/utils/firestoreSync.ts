import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { normalizeCatalogData } from '../data/defaultCatalog';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { BillingCycle, CatalogData, SubscriptionPlanId } from '../types/catalog';
import {
  sanitizeCatalogForFirestore,
  sanitizeUserProfileForFirestore,
} from './firestoreSanitizer';

interface SyncCache {
  uid: string;
  storefrontExists: boolean;
  storefrontHash: string;
  productHashes: Map<string, string>;
}

let syncCache: SyncCache | null = null;

export function clearFirestoreSyncCache(): void {
  syncCache = null;
}

function getOrResetCache(uid: string): SyncCache {
  if (!syncCache || syncCache.uid !== uid) {
    syncCache = {
      uid,
      storefrontExists: false,
      storefrontHash: '',
      productHashes: new Map<string, string>(),
    };
  }
  return syncCache;
}

export async function upsertUserProfile(params: {
  user: User;
  selectedPlan: SubscriptionPlanId;
  billingCycle: BillingCycle;
}): Promise<{ selectedPlan: SubscriptionPlanId; billingCycle: BillingCycle }> {
  const { user } = params;
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const sanitized = sanitizeUserProfileForFirestore({
    userId: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    selectedPlan: params.selectedPlan,
    billingCycle: params.billingCycle,
  });

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(userRef, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    return {
      selectedPlan: sanitized.selectedPlan,
      billingCycle: sanitized.billingCycle,
    };
  }

  const existingData = existingSnap.data();
  const nextPlan = (existingData.selectedPlan || sanitized.selectedPlan) as SubscriptionPlanId;
  const nextCycle = (existingData.billingCycle || sanitized.billingCycle) as BillingCycle;

  const needsProfileUpdate =
    existingData.email !== sanitized.email ||
    existingData.displayName !== sanitized.displayName ||
    existingData.photoUrl !== sanitized.photoUrl;

  if (needsProfileUpdate) {
    try {
      await updateDoc(userRef, {
        email: sanitized.email,
        displayName: sanitized.displayName,
        photoUrl: sanitized.photoUrl,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }

  return {
    selectedPlan: nextPlan,
    billingCycle: nextCycle,
  };
}

export async function updateUserSelectedPlanInFirestore(params: {
  uid: string;
  selectedPlan: SubscriptionPlanId;
  billingCycle: BillingCycle;
}): Promise<void> {
  const userPath = `users/${params.uid}`;
  const userRef = doc(db, 'users', params.uid);
  try {
    await updateDoc(userRef, {
      selectedPlan: params.selectedPlan,
      billingCycle: params.billingCycle,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function loadOrSeedCloudStorefront(
  uid: string,
  localFallback: CatalogData
): Promise<CatalogData> {
  const storePath = `storefronts/${uid}`;
  const productsPath = `storefronts/${uid}/products`;
  const storeRef = doc(db, 'storefronts', uid);
  const cache = getOrResetCache(uid);

  let storeSnap;
  try {
    storeSnap = await getDoc(storeRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, storePath);
  }

  if (!storeSnap.exists()) {
    await saveCloudStorefront(uid, localFallback);
    return localFallback;
  }

  cache.storefrontExists = true;
  const storeData = storeSnap.data();

  let productDocs;
  try {
    const productsQuery = query(
      collection(db, 'storefronts', uid, 'products'),
      where('ownerId', '==', uid),
      limit(20)
    );
    productDocs = await getDocs(productsQuery);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, productsPath);
  }

  const localProductMap = new Map(
    localFallback.products.map((p) => [p.id, p.imageUrl])
  );

  const loadedProducts = productDocs.docs
    .map((d) => d.data())
    .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0))
    .map((rawProd) => {
      const id = String(rawProd.id || '');
      const cloudImg = typeof rawProd.imageUrl === 'string' ? rawProd.imageUrl : '';
      const localImg = localProductMap.get(id) || '';
      const mergedImg =
        !cloudImg && localImg.startsWith('data:') ? localImg : cloudImg;

      return {
        id,
        name: String(rawProd.name || ''),
        category: String(rawProd.category || 'General'),
        price: Number(rawProd.price) || 0,
        description: String(rawProd.description || ''),
        imageUrl: mergedImg,
        available: rawProd.available !== false,
        badge: String(rawProd.badge || ''),
        duration: String(rawProd.duration || ''),
      };
    });

  const mergedLogoUrl =
    !storeData.brand?.logoUrl && localFallback.brand.logoUrl.startsWith('data:')
      ? localFallback.brand.logoUrl
      : storeData.brand?.logoUrl || '';

  const mergedBannerUrl =
    !storeData.hero?.bannerUrl && localFallback.hero.bannerUrl.startsWith('data:')
      ? localFallback.hero.bannerUrl
      : storeData.hero?.bannerUrl || '';

  const hydrated = normalizeCatalogData({
    templateId: storeData.templateId,
    plan: storeData.plan,
    brand: {
      ...(storeData.brand || {}),
      logoUrl: mergedLogoUrl,
    },
    hero: {
      ...(storeData.hero || {}),
      bannerUrl: mergedBannerUrl,
    },
    about: storeData.about,
    specialist: storeData.specialist,
    contact: storeData.contact,
    products: loadedProducts,
  });

  // Prime cache hashes so an immediate mount save doesn't re-write identical data
  const sanitized = sanitizeCatalogForFirestore(uid, hydrated);
  cache.storefrontHash = JSON.stringify(sanitized.storefront);
  cache.productHashes = new Map(
    sanitized.products.map((p) => [p.id, JSON.stringify(p)])
  );

  return hydrated;
}

export async function saveCloudStorefront(
  uid: string,
  catalog: CatalogData
): Promise<void> {
  const storePath = `storefronts/${uid}`;
  const productsPath = `storefronts/${uid}/products`;
  const storeRef = doc(db, 'storefronts', uid);
  const cache = getOrResetCache(uid);

  const { storefront, products } = sanitizeCatalogForFirestore(uid, catalog);
  const nextStoreHash = JSON.stringify(storefront);

  if (!cache.storefrontExists) {
    let snap;
    try {
      snap = await getDoc(storeRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, storePath);
    }
    cache.storefrontExists = snap.exists();
  }

  if (!cache.storefrontExists) {
    try {
      await setDoc(storeRef, {
        ...storefront,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      cache.storefrontExists = true;
      cache.storefrontHash = nextStoreHash;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, storePath);
    }
  } else if (cache.storefrontHash !== nextStoreHash) {
    try {
      await updateDoc(storeRef, {
        templateId: storefront.templateId,
        plan: storefront.plan,
        brand: storefront.brand,
        hero: storefront.hero,
        about: storefront.about,
        specialist: storefront.specialist,
        contact: storefront.contact,
        updatedAt: serverTimestamp(),
      });
      cache.storefrontHash = nextStoreHash;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, storePath);
    }
  }

  const nextProductMap = new Map(products.map((p) => [p.id, p]));
  const batch = writeBatch(db);
  let hasBatchOps = false;
  const updatedHashes = new Map(cache.productHashes);

  // Delete products removed from the catalog
  for (const existingId of cache.productHashes.keys()) {
    if (!nextProductMap.has(existingId)) {
      batch.delete(doc(db, 'storefronts', uid, 'products', existingId));
      updatedHashes.delete(existingId);
      hasBatchOps = true;
    }
  }

  // Create or update products whose sanitized payload changed
  for (const prod of products) {
    const prodHash = JSON.stringify(prod);
    const prevHash = cache.productHashes.get(prod.id);
    if (prevHash === prodHash) continue;

    const prodRef = doc(db, 'storefronts', uid, 'products', prod.id);
    if (prevHash !== undefined) {
      batch.update(prodRef, {
        name: prod.name,
        category: prod.category,
        price: prod.price,
        description: prod.description,
        imageUrl: prod.imageUrl,
        available: prod.available,
        badge: prod.badge,
        duration: prod.duration,
        sortOrder: prod.sortOrder,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(prodRef, {
        ...prod,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    updatedHashes.set(prod.id, prodHash);
    hasBatchOps = true;
  }

  if (hasBatchOps) {
    try {
      await batch.commit();
      cache.productHashes = updatedHashes;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, productsPath);
    }
  }
}
