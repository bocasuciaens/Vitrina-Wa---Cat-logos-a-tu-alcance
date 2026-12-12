import { CatalogData } from '../types/catalog';

const MAX_STATELESS_HASH_LENGTH = 16000;
const SNAPSHOT_PREFIX = 'vitrinawa_pub_';

export function encodeCatalogToBase64Url(catalog: CatalogData): string {
  const json = JSON.stringify(catalog);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function decodeCatalogFromBase64Url(value: string): CatalogData | null {
  try {
    let b64 = value.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (
      parsed &&
      typeof parsed === 'object' &&
      parsed.brand &&
      Array.isArray(parsed.products)
    ) {
      return parsed as CatalogData;
    }
    return null;
  } catch {
    return null;
  }
}

export function createPublishedLink(catalog: CatalogData): {
  url: string;
  isLocalSnapshot: boolean;
} {
  const origin =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';
  const encoded = encodeCatalogToBase64Url(catalog);

  if (encoded.length <= MAX_STATELESS_HASH_LENGTH) {
    return {
      url: `${origin}#catalog=${encoded}`,
      isLocalSnapshot: false,
    };
  }

  const snapshotId = Math.random().toString(36).slice(2, 10);
  try {
    localStorage.setItem(
      `${SNAPSHOT_PREFIX}${snapshotId}`,
      JSON.stringify(catalog)
    );
  } catch {
    // Ignore quota errors
  }
  return {
    url: `${origin}#v=${snapshotId}`,
    isLocalSnapshot: true,
  };
}

export function loadPublishedCatalogFromHash(hash: string): CatalogData | null {
  if (!hash) return null;
  if (hash.startsWith('#catalog=')) {
    return decodeCatalogFromBase64Url(hash.slice('#catalog='.length));
  }
  if (hash.startsWith('#v=')) {
    const id = hash.slice('#v='.length);
    try {
      const raw = localStorage.getItem(`${SNAPSHOT_PREFIX}${id}`);
      if (!raw) return null;
      return JSON.parse(raw) as CatalogData;
    } catch {
      return null;
    }
  }
  return null;
}
