import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  DEFAULT_SETTINGS,
  INSTAGRAM_SEED,
  NEIGHBORHOODS_SEED,
  PAGES_SEED,
  PROPERTIES_SEED,
} from '../data/propertiesSeed';
import type {
  AuditLog,
  InstagramMediaItem,
  InstagramSyncLog,
  Lead,
  NeighborhoodGuide,
  Property,
  SitePage,
  SiteSettings,
  Testimonial,
} from '../types/domain';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const LOCAL_STORAGE_KEYS = {
  properties: 'icarai_local_properties_v1',
  instagram: 'icarai_local_instagram_v1',
  neighborhoods: 'icarai_local_neighborhoods_v1',
  settings: 'icarai_local_settings_v1',
  pages: 'icarai_local_pages_v1',
  leads: 'icarai_local_leads_v1',
  testimonials: 'icarai_local_testimonials_v1',
  syncLogs: 'icarai_local_sync_logs_v1',
  auditLogs: 'icarai_local_audit_logs_v1',
};

function safeReadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

function normalizeTimestamp(val: unknown, fallback = new Date().toISOString()): string {
  if (!val) return fallback;
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return fallback;
}

export function isFirebaseAdminSignedIn(): boolean {
  const email = auth.currentUser?.email?.toLowerCase();
  return Boolean(
    auth.currentUser &&
      auth.currentUser.emailVerified &&
      (email === 'nonhu2490@gmail.com' || email === 'admin@x.com')
  );
}

function getFallbackPreviewByNeighborhood(neighborhood: string): {
  previewImageUrl: string;
  previewVideoUrl: string;
} {
  const n = neighborhood.toLowerCase();
  if (n.includes('charitas')) {
    return { previewImageUrl: '/images/cards/charitas-orla.jpg', previewVideoUrl: '/videos/clips/charitas-orla.mp4' };
  }
  if (n.includes('piratininga')) {
    return { previewImageUrl: '/images/cards/lagoa-costa.jpg', previewVideoUrl: '/videos/clips/charitas-orla.mp4' };
  }
  if (n.includes('jardim')) {
    return { previewImageUrl: '/images/cards/enseada-niteroi.jpg', previewVideoUrl: '/videos/clips/mac-niteroi.mp4' };
  }
  if (n.includes('francisco')) {
    return { previewImageUrl: '/images/cards/charitas-orla.jpg', previewVideoUrl: '/videos/clips/charitas-orla.mp4' };
  }
  if (n.includes('ingá') || n.includes('inga')) {
    return { previewImageUrl: '/images/bairro/mac-niteroi.jpg', previewVideoUrl: '/videos/clips/mac-niteroi.mp4' };
  }
  return { previewImageUrl: '/images/cards/praia-predios.jpg', previewVideoUrl: '/videos/clips/praia-predios.mp4' };
}

function isInstagramCdnUrl(url?: string | null): boolean {
  return Boolean(url && url.includes('cdninstagram.com'));
}

function enrichPropertyPreview(prop: Property): Property {
  const seedMatch = PROPERTIES_SEED.find((s) => s.id === prop.id || s.slug === prop.slug);
  const fallback = getFallbackPreviewByNeighborhood(prop.neighborhood || '');

  const cleanMedia = (prop.media || []).filter((m) => !isInstagramCdnUrl(m.url));
  const resolvedMedia = cleanMedia.length > 0 ? cleanMedia : seedMatch?.media || [];

  const rawPreviewImg = isInstagramCdnUrl(prop.previewImageUrl) ? null : prop.previewImageUrl;
  const coverFromMedia = resolvedMedia.find((m) => m.isCover)?.url || resolvedMedia[0]?.url;

  return {
    ...prop,
    code: prop.code ?? seedMatch?.code ?? null,
    priceText: prop.priceText ?? seedMatch?.priceText ?? null,
    publishedDate: prop.publishedDate ?? seedMatch?.publishedDate ?? null,
    media: resolvedMedia,
    previewImageUrl:
      rawPreviewImg || coverFromMedia || seedMatch?.previewImageUrl || fallback.previewImageUrl,
    previewVideoUrl:
      prop.previewVideoUrl || seedMatch?.previewVideoUrl || fallback.previewVideoUrl,
  };
}

function mergeSeedProperties(baseList: Property[]): Property[] {
  const byId = new Map<string, Property>();
  for (const item of baseList) {
    byId.set(item.id, enrichPropertyPreview(item));
  }
  for (const seedItem of PROPERTIES_SEED) {
    if (!byId.has(seedItem.id)) {
      byId.set(seedItem.id, enrichPropertyPreview(seedItem));
    }
  }
  return Array.from(byId.values()).sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
}

export async function fetchProperties(): Promise<Property[]> {
  try {
    const q = query(collection(db, 'properties'), orderBy('order', 'asc'));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const list = snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Property),
          id: d.id,
          createdAt: normalizeTimestamp(data.createdAt),
          updatedAt: normalizeTimestamp(data.updatedAt),
        };
      });
      return mergeSeedProperties(list);
    }
  } catch (err) {
    console.warn('Leitura Firestore properties fallback para seed/local:', err);
  }
  const local = safeReadLocal<Property[]>(LOCAL_STORAGE_KEYS.properties, PROPERTIES_SEED);
  return mergeSeedProperties(local);
}

export async function fetchInstagramMedia(): Promise<InstagramMediaItem[]> {
  try {
    const snap = await getDocs(collection(db, 'instagramMedia'));
    if (!snap.empty) {
      const cloud = snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as InstagramMediaItem),
          id: d.id,
          createdAt: normalizeTimestamp(data.createdAt),
          updatedAt: normalizeTimestamp(data.updatedAt),
        };
      });
      const byId = new Map<string, InstagramMediaItem>();
      cloud.forEach((c) => byId.set(c.id, c));
      INSTAGRAM_SEED.forEach((s) => {
        if (!byId.has(s.id)) byId.set(s.id, s);
      });
      return Array.from(byId.values());
    }
  } catch (err) {
    console.warn('Leitura Firestore instagramMedia fallback:', err);
  }
  const local = safeReadLocal<InstagramMediaItem[]>(LOCAL_STORAGE_KEYS.instagram, INSTAGRAM_SEED);
  const byId = new Map<string, InstagramMediaItem>();
  local.forEach((c) => byId.set(c.id, c));
  INSTAGRAM_SEED.forEach((s) => {
    if (!byId.has(s.id)) byId.set(s.id, s);
  });
  return Array.from(byId.values());
}

export async function fetchNeighborhoods(): Promise<NeighborhoodGuide[]> {
  try {
    const snap = await getDocs(collection(db, 'neighborhoods'));
    if (!snap.empty) {
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as NeighborhoodGuide),
          id: d.id,
          updatedAt: normalizeTimestamp(data.updatedAt),
        };
      });
    }
  } catch (err) {
    console.warn('Leitura Firestore neighborhoods fallback:', err);
  }
  return safeReadLocal<NeighborhoodGuide[]>(LOCAL_STORAGE_KEYS.neighborhoods, NEIGHBORHOODS_SEED);
}

export async function fetchSettings(): Promise<SiteSettings> {
  try {
    const snap = await getDocs(collection(db, 'settings'));
    if (!snap.empty) {
      const mainDoc = snap.docs.find((d) => d.id === 'main') || snap.docs[0];
      const data = mainDoc.data();
      return {
        ...(data as SiteSettings),
        id: mainDoc.id,
        updatedAt: normalizeTimestamp(data.updatedAt),
      };
    }
  } catch (err) {
    console.warn('Leitura Firestore settings fallback:', err);
  }
  return safeReadLocal<SiteSettings>(LOCAL_STORAGE_KEYS.settings, DEFAULT_SETTINGS);
}

export async function fetchPages(): Promise<SitePage[]> {
  try {
    const snap = await getDocs(collection(db, 'pages'));
    if (!snap.empty) {
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as SitePage),
          id: d.id,
          updatedAt: normalizeTimestamp(data.updatedAt),
        };
      });
    }
  } catch (err) {
    console.warn('Leitura Firestore pages fallback:', err);
  }
  return safeReadLocal<SitePage[]>(LOCAL_STORAGE_KEYS.pages, PAGES_SEED);
}

export async function fetchTestimonials(adminMode = false): Promise<Testimonial[]> {
  try {
    const snap = await getDocs(collection(db, 'testimonials'));
    if (!snap.empty) {
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            ...(data as Testimonial),
            id: d.id,
            createdAt: normalizeTimestamp(data.createdAt),
          };
        })
        .filter((t) => adminMode || t.published);
    }
  } catch {
    // Expected when empty or non-admin querying unpublished docs
  }
  const local = safeReadLocal<Testimonial[]>(LOCAL_STORAGE_KEYS.testimonials, []);
  return adminMode ? local : local.filter((t) => t.published);
}

export async function submitLead(input: {
  name: string;
  phone: string;
  email: string;
  interestType: Lead['interestType'];
  propertyId: string | null;
  propertyTitle: string | null;
  neighborhood: string;
  propertyType: string;
  bedrooms: string;
  message: string;
  sourcePath: string;
  lgpdConsent: boolean;
}): Promise<{ ok: boolean; savedToCloud: boolean; lead: Lead }> {
  const id = `lead_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const nowIso = new Date().toISOString();
  const lead: Lead = {
    id,
    name: input.name.trim().slice(0, 120),
    phone: input.phone.trim().slice(0, 32),
    email: input.email.trim().slice(0, 160),
    interestType: input.interestType,
    propertyId: input.propertyId || null,
    propertyTitle: input.propertyTitle || null,
    neighborhood: input.neighborhood.trim().slice(0, 100),
    propertyType: input.propertyType.trim().slice(0, 60),
    bedrooms: input.bedrooms.trim().slice(0, 20),
    message: input.message.trim().slice(0, 2000),
    sourcePath: input.sourcePath.slice(0, 200),
    lgpdConsent: true,
    status: 'new',
    createdAt: nowIso,
  };

  // Always mirror locally so admin preview shows leads even before Firebase login
  const existing = safeReadLocal<Lead[]>(LOCAL_STORAGE_KEYS.leads, []);
  safeWriteLocal(LOCAL_STORAGE_KEYS.leads, [lead, ...existing]);

  try {
    await setDoc(doc(db, 'leads', id), {
      ...lead,
      createdAt: serverTimestamp(),
    });
    return { ok: true, savedToCloud: true, lead };
  } catch (err) {
    console.warn('Lead salvo localmente; Firestore recusou escrita pública ou offline:', err);
    return { ok: true, savedToCloud: false, lead };
  }
}

export async function fetchLeads(): Promise<Lead[]> {
  if (isFirebaseAdminSignedIn()) {
    try {
      const q = query(collection(db, 'leads'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      const cloudLeads = snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Lead),
          id: d.id,
          createdAt: normalizeTimestamp(data.createdAt),
        };
      });
      if (cloudLeads.length > 0) return cloudLeads;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'leads');
    }
  }
  return safeReadLocal<Lead[]>(LOCAL_STORAGE_KEYS.leads, []);
}

export async function updateLeadStatus(lead: Lead, status: Lead['status']): Promise<void> {
  const local = safeReadLocal<Lead[]>(LOCAL_STORAGE_KEYS.leads, []);
  const updated = local.map((l) => (l.id === lead.id ? { ...l, status } : l));
  safeWriteLocal(LOCAL_STORAGE_KEYS.leads, updated);

  if (isFirebaseAdminSignedIn()) {
    try {
      await setDoc(
        doc(db, 'leads', lead.id),
        {
          ...lead,
          status,
          createdAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `leads/${lead.id}`);
    }
  }
}

export async function saveProperty(property: Property, actorEmail: string): Promise<{ cloudSaved: boolean }> {
  const nowIso = new Date().toISOString();
  const cleanProperty: Property = {
    ...property,
    id: property.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128),
    updatedAt: nowIso,
    createdAt: property.createdAt || nowIso,
  };

  const current = safeReadLocal<Property[]>(LOCAL_STORAGE_KEYS.properties, PROPERTIES_SEED);
  const exists = current.some((p) => p.id === cleanProperty.id);
  const next = exists
    ? current.map((p) => (p.id === cleanProperty.id ? cleanProperty : p))
    : [cleanProperty, ...current];
  safeWriteLocal(LOCAL_STORAGE_KEYS.properties, next);
  await recordAuditLog('save_property', 'properties', cleanProperty.id, actorEmail);

  if (isFirebaseAdminSignedIn()) {
    try {
      await setDoc(doc(db, 'properties', cleanProperty.id), {
        ...cleanProperty,
        createdAt: exists ? new Date(cleanProperty.createdAt) : serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { cloudSaved: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `properties/${cleanProperty.id}`);
    }
  }
  return { cloudSaved: false };
}

export async function removeProperty(propertyId: string, actorEmail: string): Promise<{ cloudDeleted: boolean }> {
  const current = safeReadLocal<Property[]>(LOCAL_STORAGE_KEYS.properties, PROPERTIES_SEED);
  safeWriteLocal(
    LOCAL_STORAGE_KEYS.properties,
    current.filter((p) => p.id !== propertyId)
  );
  await recordAuditLog('delete_property', 'properties', propertyId, actorEmail);

  if (isFirebaseAdminSignedIn()) {
    try {
      await deleteDoc(doc(db, 'properties', propertyId));
      return { cloudDeleted: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `properties/${propertyId}`);
    }
  }
  return { cloudDeleted: false };
}

export async function saveSettings(settings: SiteSettings, actorEmail: string): Promise<{ cloudSaved: boolean }> {
  const updated: SiteSettings = { ...settings, id: 'main', updatedAt: new Date().toISOString() };
  safeWriteLocal(LOCAL_STORAGE_KEYS.settings, updated);
  await recordAuditLog('update_settings', 'settings', 'main', actorEmail);

  if (isFirebaseAdminSignedIn()) {
    try {
      await setDoc(doc(db, 'settings', 'main'), {
        ...updated,
        updatedAt: serverTimestamp(),
      });
      return { cloudSaved: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/main');
    }
  }
  return { cloudSaved: false };
}

export async function saveSitePage(page: SitePage, actorEmail: string): Promise<{ cloudSaved: boolean }> {
  const updated: SitePage = { ...page, updatedAt: new Date().toISOString() };
  const current = safeReadLocal<SitePage[]>(LOCAL_STORAGE_KEYS.pages, PAGES_SEED);
  const exists = current.some((p) => p.id === updated.id);
  safeWriteLocal(
    LOCAL_STORAGE_KEYS.pages,
    exists ? current.map((p) => (p.id === updated.id ? updated : p)) : [...current, updated]
  );
  await recordAuditLog('update_page', 'pages', updated.id, actorEmail);

  if (isFirebaseAdminSignedIn()) {
    try {
      await setDoc(doc(db, 'pages', updated.id), {
        ...updated,
        updatedAt: serverTimestamp(),
      });
      return { cloudSaved: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `pages/${updated.id}`);
    }
  }
  return { cloudSaved: false };
}

export async function saveNeighborhoodGuide(guide: NeighborhoodGuide, actorEmail: string): Promise<{ cloudSaved: boolean }> {
  const updated: NeighborhoodGuide = { ...guide, updatedAt: new Date().toISOString() };
  const current = safeReadLocal<NeighborhoodGuide[]>(LOCAL_STORAGE_KEYS.neighborhoods, NEIGHBORHOODS_SEED);
  safeWriteLocal(
    LOCAL_STORAGE_KEYS.neighborhoods,
    current.map((n) => (n.id === updated.id ? updated : n))
  );
  await recordAuditLog('update_neighborhood', 'neighborhoods', updated.id, actorEmail);

  if (isFirebaseAdminSignedIn()) {
    try {
      await setDoc(doc(db, 'neighborhoods', updated.id), {
        ...updated,
        updatedAt: serverTimestamp(),
      });
      return { cloudSaved: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `neighborhoods/${updated.id}`);
    }
  }
  return { cloudSaved: false };
}

export async function saveInstagramItem(item: InstagramMediaItem, actorEmail: string): Promise<{ cloudSaved: boolean }> {
  const updated: InstagramMediaItem = { ...item, updatedAt: new Date().toISOString() };
  const current = safeReadLocal<InstagramMediaItem[]>(LOCAL_STORAGE_KEYS.instagram, INSTAGRAM_SEED);
  const exists = current.some((i) => i.id === updated.id);
  safeWriteLocal(
    LOCAL_STORAGE_KEYS.instagram,
    exists ? current.map((i) => (i.id === updated.id ? updated : i)) : [updated, ...current]
  );
  await recordAuditLog('update_instagram_item', 'instagramMedia', updated.id, actorEmail);

  if (isFirebaseAdminSignedIn()) {
    try {
      await setDoc(doc(db, 'instagramMedia', updated.id), {
        ...updated,
        createdAt: exists ? new Date(updated.createdAt) : serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { cloudSaved: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `instagramMedia/${updated.id}`);
    }
  }
  return { cloudSaved: false };
}

export async function recordSyncLog(log: Omit<InstagramSyncLog, 'id' | 'createdAt'>): Promise<InstagramSyncLog> {
  const entry: InstagramSyncLog = {
    id: `sync_${Date.now()}`,
    ...log,
    createdAt: new Date().toISOString(),
  };
  const current = safeReadLocal<InstagramSyncLog[]>(LOCAL_STORAGE_KEYS.syncLogs, []);
  safeWriteLocal(LOCAL_STORAGE_KEYS.syncLogs, [entry, ...current].slice(0, 30));

  if (isFirebaseAdminSignedIn()) {
    try {
      await setDoc(doc(db, 'instagramSyncLogs', entry.id), {
        ...entry,
        createdAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking
    }
  }
  return entry;
}

export async function fetchSyncLogs(): Promise<InstagramSyncLog[]> {
  if (isFirebaseAdminSignedIn()) {
    try {
      const q = query(collection(db, 'instagramSyncLogs'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      if (!snap.empty) {
        return snap.docs.map((d) => ({
          ...(d.data() as InstagramSyncLog),
          id: d.id,
          createdAt: normalizeTimestamp(d.data().createdAt),
        }));
      }
    } catch {
      // Fallback
    }
  }
  return safeReadLocal<InstagramSyncLog[]>(LOCAL_STORAGE_KEYS.syncLogs, []);
}

export async function recordAuditLog(
  action: string,
  entity: string,
  entityId: string,
  actorEmail: string
): Promise<void> {
  const entry: AuditLog = {
    id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    action,
    entity,
    entityId,
    actorEmail,
    createdAt: new Date().toISOString(),
  };
  const current = safeReadLocal<AuditLog[]>(LOCAL_STORAGE_KEYS.auditLogs, []);
  safeWriteLocal(LOCAL_STORAGE_KEYS.auditLogs, [entry, ...current].slice(0, 50));

  if (isFirebaseAdminSignedIn()) {
    try {
      await setDoc(doc(db, 'auditLogs', entry.id), {
        ...entry,
        createdAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking
    }
  }
}

export async function seedFirestoreIfEmpty(actorEmail: string): Promise<{ seeded: boolean; count: number }> {
  if (!isFirebaseAdminSignedIn()) {
    return { seeded: false, count: 0 };
  }

  let count = 0;
  try {
    const existingProps = await getDocs(collection(db, 'properties'));
    const existingPropIds = new Set(existingProps.docs.map((d) => d.id));
    const localProps = mergeSeedProperties(
      safeReadLocal<Property[]>(LOCAL_STORAGE_KEYS.properties, PROPERTIES_SEED)
    );
    for (const prop of localProps) {
      if (!existingPropIds.has(prop.id)) {
        await setDoc(doc(db, 'properties', prop.id), {
          ...prop,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count++;
      }
    }

    const existingSettings = await getDocs(collection(db, 'settings'));
    if (existingSettings.empty) {
      const localSettings = safeReadLocal<SiteSettings>(LOCAL_STORAGE_KEYS.settings, DEFAULT_SETTINGS);
      await setDoc(doc(db, 'settings', 'main'), {
        ...localSettings,
        id: 'main',
        updatedAt: serverTimestamp(),
      });
      count++;
    }

    const existingIg = await getDocs(collection(db, 'instagramMedia'));
    if (existingIg.empty) {
      const localIg = safeReadLocal<InstagramMediaItem[]>(LOCAL_STORAGE_KEYS.instagram, INSTAGRAM_SEED);
      for (const item of localIg) {
        await setDoc(doc(db, 'instagramMedia', item.id), {
          ...item,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count++;
      }
    }

    const existingNeighborhoods = await getDocs(collection(db, 'neighborhoods'));
    if (existingNeighborhoods.empty) {
      const localN = safeReadLocal<NeighborhoodGuide[]>(LOCAL_STORAGE_KEYS.neighborhoods, NEIGHBORHOODS_SEED);
      for (const n of localN) {
        await setDoc(doc(db, 'neighborhoods', n.id), {
          ...n,
          updatedAt: serverTimestamp(),
        });
        count++;
      }
    }

    const existingPages = await getDocs(collection(db, 'pages'));
    if (existingPages.empty) {
      const localPages = safeReadLocal<SitePage[]>(LOCAL_STORAGE_KEYS.pages, PAGES_SEED);
      for (const p of localPages) {
        await setDoc(doc(db, 'pages', p.id), {
          ...p,
          updatedAt: serverTimestamp(),
        });
        count++;
      }
    }

    if (count > 0) {
      await addDoc(collection(db, 'auditLogs'), {
        id: `seed_${Date.now()}`,
        action: 'auto_seed_firestore',
        entity: 'system',
        entityId: 'initial',
        actorEmail,
        createdAt: serverTimestamp(),
      });
    }
    return { seeded: count > 0, count };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seed');
  }
}
