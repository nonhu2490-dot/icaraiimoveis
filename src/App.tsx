import React, { Suspense, lazy, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { CinemaIntro, shouldPlayIntro } from './components/CinemaIntro';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { ScrollProgressBar } from './components/MotionPrimitives';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { VirtualAssistant } from './components/VirtualAssistant';
import { SiteProvider, useSiteData } from './context/SiteContext';
import { HomePage } from './pages/HomePage';

// Code-split secondary & heavy admin routes so Home mounts instantly behind CinemaIntro
const PropertiesPage = lazy(() =>
  import('./pages/PropertiesPage').then((m) => ({ default: m.PropertiesPage }))
);
const PropertyDetailPage = lazy(() =>
  import('./pages/PropertyDetailPage').then((m) => ({ default: m.PropertyDetailPage }))
);
const NeighborhoodPage = lazy(() =>
  import('./pages/NeighborhoodPage').then((m) => ({ default: m.NeighborhoodPage }))
);
const BrokerPage = lazy(() =>
  import('./pages/BrokerPage').then((m) => ({ default: m.BrokerPage }))
);
const InstagramFeedPage = lazy(() =>
  import('./pages/InstagramFeedPage').then((m) => ({ default: m.InstagramFeedPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const SellPropertyPage = lazy(() =>
  import('./pages/SellPropertyPage').then((m) => ({ default: m.SellPropertyPage }))
);
const PrivacyPage = lazy(() =>
  import('./pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);

function AppShell() {
  const { settings } = useSiteData();
  const location = useLocation();

  const [introActive, setIntroActive] = useState<boolean>(() =>
    shouldPlayIntro(true, window.location.pathname, window.location.hash)
  );

  const showIntroNow =
    introActive && settings.introEnabled && location.pathname === '/' && !location.hash;

  return (
    <>
      {showIntroNow && (
        <CinemaIntro
          heroImageUrl="/images/hero-orla-icarai.jpg"
          brandTitle={settings.brandName || 'Icaraí Imóveis'}
          onComplete={() => setIntroActive(false)}
        />
      )}

      {!showIntroNow && <ScrollProgressBar />}

      <div className="min-h-screen flex flex-col bg-[#F4EFE6] text-[#14202B]">
        <SiteHeader />

        <main tabIndex={-1} className="flex-1 focus:outline-none">
          <Suspense
            fallback={
              <div className="min-h-[60vh] flex items-center justify-center bg-[#F4EFE6] text-xs uppercase tracking-[0.16em] text-[#6B7A83]">
                Carregando...
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/imoveis" element={<PropertiesPage />} />
              <Route path="/imoveis/:slug" element={<PropertyDetailPage />} />
              <Route path="/bairros/:slug" element={<NeighborhoodPage />} />
              <Route path="/a-corretora" element={<BrokerPage />} />
              <Route path="/instagram" element={<InstagramFeedPage />} />
              <Route path="/contato" element={<ContactPage />} />
              <Route path="/vender" element={<SellPropertyPage />} />
              <Route path="/privacidade" element={<PrivacyPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<HomePage />} />
            </Routes>
          </Suspense>
        </main>

        <SiteFooter />
        {!showIntroNow && <VirtualAssistant />}
        {!showIntroNow && <FloatingWhatsApp />}
      </div>
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <SiteProvider>
          <BrowserRouter>
            <AppShell />
          </BrowserRouter>
        </SiteProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
