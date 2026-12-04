import React, { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  DEFAULT_SETTINGS,
  INSTAGRAM_SEED,
  NEIGHBORHOODS_SEED,
  PAGES_SEED,
  PROPERTIES_SEED,
} from '../data/propertiesSeed';
import {
  fetchInstagramMedia,
  fetchNeighborhoods,
  fetchPages,
  fetchProperties,
  fetchSettings,
  fetchTestimonials,
} from '../lib/dataService';
import { auth } from '../lib/firebase';
import type {
  InstagramMediaItem,
  NeighborhoodGuide,
  Property,
  SitePage,
  SiteSettings,
  Testimonial,
} from '../types/domain';

interface SiteContextValue {
  properties: Property[];
  instagramMedia: InstagramMediaItem[];
  neighborhoods: NeighborhoodGuide[];
  settings: SiteSettings;
  pages: SitePage[];
  testimonials: Testimonial[];
  loading: boolean;
  firebaseUser: User | null;
  authReady: boolean;
  refreshData: () => Promise<void>;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export function SiteProvider({ children }: { children: ReactNode }) {
  const [properties, setProperties] = useState<Property[]>(PROPERTIES_SEED);
  const [instagramMedia, setInstagramMedia] = useState<InstagramMediaItem[]>(INSTAGRAM_SEED);
  const [neighborhoods, setNeighborhoods] = useState<NeighborhoodGuide[]>(NEIGHBORHOODS_SEED);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [pages, setPages] = useState<SitePage[]>(PAGES_SEED);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const refreshData = useCallback(async () => {
    try {
      const [propsData, igData, neighData, settingsData, pagesData, testData] = await Promise.all([
        fetchProperties(),
        fetchInstagramMedia(),
        fetchNeighborhoods(),
        fetchSettings(),
        fetchPages(),
        fetchTestimonials(false),
      ]);
      setProperties(propsData);
      setInstagramMedia(igData);
      setNeighborhoods(neighData);
      setSettings(settingsData);
      setPages(pagesData);
      setTestimonials(testData);
    } catch (err) {
      console.error('Erro ao carregar dados do site:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const isAdminRoute = window.location.pathname.startsWith('/admin');
    if (isAdminRoute) {
      refreshData();
      return;
    }

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(() => {
        refreshData();
      }, { timeout: 600 });
      return () => win.cancelIdleCallback?.(idleId);
    }

    const timer = window.setTimeout(() => {
      refreshData();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [refreshData]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  return (
    <SiteContext.Provider
      value={{
        properties,
        instagramMedia,
        neighborhoods,
        settings,
        pages,
        testimonials,
        loading,
        firebaseUser,
        authReady,
        refreshData,
      }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSiteData(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) {
    throw new Error('useSiteData deve ser usado dentro de SiteProvider');
  }
  return ctx;
}
