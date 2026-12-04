import React, { useCallback, useEffect, useState } from 'react';
import { signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useSiteData } from '../context/SiteContext';
import { deleteMediaFromVercelBlob, uploadMediaViaVercelBlob } from '../lib/blobUpload';
import {
  fetchLeads,
  fetchSyncLogs,
  isFirebaseAdminSignedIn,
  recordSyncLog,
  removeProperty,
  saveInstagramItem,
  saveNeighborhoodGuide,
  saveProperty,
  saveSettings,
  saveSitePage,
  seedFirestoreIfEmpty,
  updateLeadStatus,
} from '../lib/dataService';
import { auth, googleProvider } from '../lib/firebase';
import { extractInstagramShortcode, formatPropertyPrice } from '../lib/whatsapp';
import type {
  InstagramMediaItem,
  InstagramSyncLog,
  Lead,
  NeighborhoodGuide,
  Property,
  PropertyStatus,
  PropertyType,
  SitePage,
  SiteSettings,
} from '../types/domain';

type AdminTab = 'imoveis' | 'instagram' | 'leads' | 'conteudo' | 'intro-config' | 'diagnostico';

interface ServerAuthStatus {
  configured: boolean;
  needsClaim: boolean;
  mode: 'env' | 'claimed' | 'unclaimed';
  authenticated: boolean;
  email: string | null;
  blobConfigured: boolean;
  instagram: {
    status: 'awaiting_credentials' | 'connected' | 'token_expired' | 'permission_error' | 'error';
    connected: boolean;
    account: string;
    message: string;
    checkedAt: string;
  };
}

function createEmptyProperty(): Property {
  const now = new Date().toISOString();
  const id = `imovel-${Date.now()}`;
  return {
    id,
    slug: id,
    title: '',
    building: '',
    street: '',
    neighborhood: 'Icaraí',
    city: 'Niterói',
    state: 'RJ',
    type: 'Apartamento',
    code: null,
    price: null,
    priceText: null,
    condoFee: null,
    iptu: null,
    areaM2: null,
    bedrooms: null,
    suites: null,
    bathrooms: null,
    parking: null,
    floor: null,
    features: [],
    descriptionOriginal: '',
    descriptionEditorial: null,
    media: [],
    previewImageUrl: null,
    previewVideoUrl: null,
    instagramUrl: 'https://www.instagram.com/icarai.imoveis/',
    instagramShortcode: null,
    instagramPublishedAt: null,
    publishedDate: null,
    status: 'Verificar disponibilidade',
    featured: false,
    order: 99,
    verifyFlags: [],
    nearbyPoints: ['Praia de Icaraí'],
    createdAt: now,
    updatedAt: now,
  };
}

export function AdminPage() {
  const {
    properties,
    instagramMedia,
    neighborhoods,
    settings,
    pages,
    firebaseUser,
    refreshData,
  } = useSiteData();

  // Bearer token held strictly in React memory (never localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const [serverStatus, setServerStatus] = useState<ServerAuthStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);

  // Login / First-run claim form
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Panel state
  const [activeTab, setActiveTab] = useState<AdminTab>('imoveis');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [syncLogs, setSyncLogs] = useState<InstagramSyncLog[]>([]);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Property editing
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadingPropertyVideo, setUploadingPropertyVideo] = useState(false);
  const [savingProperty, setSavingProperty] = useState(false);

  // Settings & content editing
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(settings);
  const [uploadingIntro, setUploadingIntro] = useState(false);
  const [pagesDraft, setPagesDraft] = useState<SitePage[]>(pages);
  const [neighborhoodDraft, setNeighborhoodDraft] = useState<NeighborhoodGuide[]>(neighborhoods);
  const [syncingIg, setSyncingIg] = useState(false);
  const [seedingCloud, setSeedingCloud] = useState(false);
  const [migratingCapas, setMigratingCapas] = useState(false);

  useEffect(() => {
    document.title = 'Área da Corretora | Icaraí Imóveis';
  }, []);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  useEffect(() => {
    setPagesDraft(pages);
  }, [pages]);

  useEffect(() => {
    setNeighborhoodDraft(neighborhoods);
  }, [neighborhoods]);

  const loadServerStatus = useCallback(async (tokenOverride?: string | null) => {
    try {
      const headers: Record<string, string> = {};
      const t = tokenOverride ?? adminToken;
      if (t) headers['Authorization'] = `Bearer ${t}`;
      if (auth.currentUser) {
        headers['X-Firebase-Token'] = await auth.currentUser.getIdToken();
      }
      const res = await fetch('/api/admin/status', { headers });
      const data = (await res.json()) as ServerAuthStatus;
      setServerStatus(data);
      if (data.authenticated && data.email) {
        setAdminEmail(data.email);
      }
    } catch {
      // Offline / static fallback
    } finally {
      setStatusLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    loadServerStatus();
  }, [loadServerStatus, firebaseUser]);

  const isFirebaseAdmin = isFirebaseAdminSignedIn();
  const isAuthenticated = Boolean(adminToken || isFirebaseAdmin);
  const currentActorEmail = adminEmail || firebaseUser?.email || 'admin@icarai.imoveis';

  const loadAdminRecords = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [leadsList, logsList] = await Promise.all([fetchLeads(), fetchSyncLogs()]);
      setLeads(leadsList);
      setSyncLogs(logsList);
    } catch (err) {
      console.warn('Erro ao carregar leads/logs:', err);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadAdminRecords();
  }, [loadAdminRecords]);

  // Auto-seed Firestore once when a verified Firebase Admin signs in
  useEffect(() => {
    if (!isFirebaseAdmin || !firebaseUser?.email) return;
    seedFirestoreIfEmpty(firebaseUser.email)
      .then((res) => {
        if (res.seeded) {
          refreshData();
          setNotice({
            type: 'ok',
            text: `Catálogo inicial (${res.count} registros) sincronizado automaticamente com o Firestore.`,
          });
        }
      })
      .catch(() => {});
  }, [isFirebaseAdmin, firebaseUser, refreshData]);

  const handleServerAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);

    const email = emailInput.trim();
    const password = passwordInput;

    try {
      // 1. Try Firebase Email/Password silently if user enabled it in Firebase Console
      try {
        await signInWithEmailAndPassword(auth, email, password);
      } catch {
        // Expected when Firebase Email/Password is not enabled manually; proceed with server auth
      }

      // 2. Server-side scrypt claim or login
      const endpoint = serverStatus?.needsClaim ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        token?: string;
        email?: string;
        error?: string;
      };

      if (!data.ok || !data.token) {
        setAuthError(data.error || 'Não foi possível entrar. Verifique e-mail e senha.');
        return;
      }

      setAdminToken(data.token);
      setAdminEmail(data.email || email);
      setPasswordInput('');
      await loadServerStatus(data.token);
    } catch {
      setAuthError('Falha de comunicação com o servidor de autenticação.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      await loadServerStatus();
    } catch (err) {
      setAuthError(
        err instanceof Error && err.message.includes('popup')
          ? 'O navegador bloqueou a janela do Google. Permita pop-ups e tente novamente.'
          : 'Não foi possível autenticar com o Google.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    setAdminToken(null);
    setAdminEmail(null);
    if (auth.currentUser) {
      await signOut(auth);
    }
    await loadServerStatus(null);
  };

  const getFirebaseIdToken = async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  };

  const handleSaveProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProperty) return;
    if (!editingProperty.title.trim()) {
      setNotice({ type: 'err', text: 'Informe o título do imóvel.' });
      return;
    }
    setSavingProperty(true);
    setNotice(null);
    try {
      const slug =
        editingProperty.slug.trim() ||
        editingProperty.title
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');

      const shortcode = extractInstagramShortcode(editingProperty.instagramUrl);
      const { cloudSaved } = await saveProperty(
        {
          ...editingProperty,
          slug,
          instagramShortcode: shortcode,
        },
        currentActorEmail
      );
      await refreshData();
      setEditingProperty(null);
      setNotice({
        type: 'ok',
        text: cloudSaved
          ? 'Imóvel salvo no Firestore e refletido no site.'
          : 'Imóvel salvo localmente no navegador. Conecte o Google Firebase em Diagnóstico para publicar na nuvem para todos.',
      });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao salvar imóvel.',
      });
    } finally {
      setSavingProperty(false);
    }
  };

  const handleDeleteProperty = async (id: string) => {
    setNotice(null);
    try {
      await removeProperty(id, currentActorEmail);
      await refreshData();
      if (editingProperty?.id === id) setEditingProperty(null);
      setNotice({ type: 'ok', text: 'Imóvel removido do catálogo.' });
    } catch (err) {
      setNotice({ type: 'err', text: err instanceof Error ? err.message : 'Erro ao remover.' });
    }
  };

  const handlePhotoUpload = async (files: FileList | null) => {
    if (!files || !editingProperty) return;
    setUploadingPhotos(true);
    setNotice(null);
    try {
      const fbToken = await getFirebaseIdToken();
      const uploadedMedia = [...editingProperty.media];

      for (const file of Array.from(files)) {
        const res = await uploadMediaViaVercelBlob({
          file,
          folder: 'imoveis',
          adminToken,
          firebaseToken: fbToken,
        });

        if (!res.ok || !res.url) {
          setNotice({
            type: 'err',
            text:
              res.code === 'BLOB_NOT_CONFIGURED'
                ? 'Vercel Blob não está configurado neste ambiente (configure BLOB_READ_WRITE_TOKEN no Vercel / Secrets).'
                : res.error || 'Erro no upload para o Vercel Blob.',
          });
          break;
        }

        uploadedMedia.push({
          url: res.url,
          alt: `${editingProperty.title || 'Imóvel Icaraí Imóveis'} — foto`,
          source: 'vercel-blob',
          isCover: uploadedMedia.length === 0,
        });
      }

      setEditingProperty({ ...editingProperty, media: uploadedMedia });
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleRemovePhoto = async (index: number) => {
    if (!editingProperty) return;
    const item = editingProperty.media[index];
    if (item?.url.includes('.blob.vercel-storage.com')) {
      const fbToken = await getFirebaseIdToken();
      await deleteMediaFromVercelBlob({ url: item.url, adminToken, firebaseToken: fbToken }).catch(
        () => {}
      );
    }
    const nextMedia = editingProperty.media.filter((_, i) => i !== index);
    if (nextMedia.length > 0 && !nextMedia.some((m) => m.isCover)) {
      nextMedia[0] = { ...nextMedia[0], isCover: true };
    }
    setEditingProperty({ ...editingProperty, media: nextMedia });
  };

  const handlePropertyVideoUpload = async (files: FileList | null) => {
    if (!files || files.length === 0 || !editingProperty) return;
    setUploadingPropertyVideo(true);
    setNotice(null);
    try {
      const fbToken = await getFirebaseIdToken();
      const res = await uploadMediaViaVercelBlob({
        file: files[0],
        folder: 'videos',
        adminToken,
        firebaseToken: fbToken,
      });
      if (!res.ok || !res.url) {
        setNotice({
          type: 'err',
          text:
            res.code === 'BLOB_NOT_CONFIGURED'
              ? 'Vercel Blob não configurado neste ambiente (configure BLOB_READ_WRITE_TOKEN no Vercel).'
              : res.error || 'Erro no upload de vídeo para o Vercel Blob.',
        });
        return;
      }
      setEditingProperty({ ...editingProperty, previewVideoUrl: res.url });
      setNotice({
        type: 'ok',
        text: 'Vídeo do imóvel enviado via Vercel Blob. Clique em "Salvar imóvel" para publicar.',
      });
    } finally {
      setUploadingPropertyVideo(false);
    }
  };

  const handleMigrateCapasToBlob = async () => {
    const targets = properties.filter((p) => {
      const cover = p.media.find((m) => m.isCover)?.url || p.media[0]?.url || p.previewImageUrl || '';
      return cover.startsWith('/images/capas/');
    });

    if (targets.length === 0) {
      setNotice({
        type: 'ok',
        text: 'Todas as capas em /images/capas/ já foram migradas para nuvem.',
      });
      return;
    }

    setMigratingCapas(true);
    setNotice(null);
    let migratedCount = 0;

    try {
      const fbToken = await getFirebaseIdToken();
      for (const prop of targets) {
        const localPath =
          prop.media.find((m) => m.isCover)?.url || prop.media[0]?.url || prop.previewImageUrl || '';
        const response = await fetch(localPath);
        if (!response.ok) continue;

        const blob = await response.blob();
        const filename = localPath.split('/').pop() || `${prop.slug}.jpg`;
        const file = new File([blob], filename, { type: blob.type || 'image/jpeg' });

        const res = await uploadMediaViaVercelBlob({
          file,
          folder: 'imoveis',
          adminToken,
          firebaseToken: fbToken,
        });

        if (!res.ok || !res.url) {
          setNotice({
            type: 'err',
            text:
              res.code === 'BLOB_NOT_CONFIGURED'
                ? 'Configure BLOB_READ_WRITE_TOKEN na Vercel (Storage -> Blob) para migrar as capas locais para o Vercel Blob.'
                : res.error || 'Erro ao enviar capas para o Vercel Blob.',
          });
          return;
        }

        const nextMedia =
          prop.media.length > 0
            ? prop.media.map((m, i) =>
                m.url === localPath || (i === 0 && m.isCover)
                  ? { ...m, url: res.url!, source: 'vercel-blob' as const, isCover: true }
                  : m
              )
            : [
                {
                  url: res.url,
                  alt: `${prop.title} — capa`,
                  source: 'vercel-blob' as const,
                  isCover: true,
                },
              ];

        await saveProperty(
          {
            ...prop,
            previewImageUrl: res.url,
            media: nextMedia,
          },
          currentActorEmail
        );
        migratedCount += 1;
      }

      await refreshData();
      setNotice({
        type: 'ok',
        text: `${migratedCount} capas enviadas para o Vercel Blob e atualizadas no catálogo.`,
      });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erro ao migrar capas para Vercel Blob.',
      });
    } finally {
      setMigratingCapas(false);
    }
  };

  const handleIntroVideoUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingIntro(true);
    setNotice(null);
    try {
      const fbToken = await getFirebaseIdToken();
      const res = await uploadMediaViaVercelBlob({
        file: files[0],
        folder: 'videos',
        adminToken,
        firebaseToken: fbToken,
      });
      if (!res.ok || !res.url) {
        setNotice({
          type: 'err',
          text:
            res.code === 'BLOB_NOT_CONFIGURED'
              ? 'Configure BLOB_READ_WRITE_TOKEN para enviar novo vídeo de intro via Vercel Blob.'
              : res.error || 'Erro ao enviar vídeo.',
        });
        return;
      }
      const nextSettings = { ...settingsDraft, introVideoUrl: res.url };
      setSettingsDraft(nextSettings);
      await saveSettings(nextSettings, currentActorEmail);
      await refreshData();
      setNotice({ type: 'ok', text: 'Novo vídeo de abertura enviado via Vercel Blob e salvo.' });
    } finally {
      setUploadingIntro(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const { cloudSaved } = await saveSettings(settingsDraft, currentActorEmail);
    await refreshData();
    setNotice({
      type: 'ok',
      text: cloudSaved
        ? 'Configurações salvas no Firestore.'
        : 'Configurações salvas localmente.',
    });
  };

  const handleSyncInstagram = async () => {
    setSyncingIg(true);
    setNotice(null);
    try {
      const fbToken = await getFirebaseIdToken();
      const headers: Record<string, string> = {};
      if (adminToken) headers['Authorization'] = `Bearer ${adminToken}`;
      if (fbToken) headers['X-Firebase-Token'] = fbToken;

      const res = await fetch('/api/instagram/sync', { method: 'POST', headers });
      const data = (await res.json()) as {
        ok: boolean;
        status: InstagramSyncLog['status'];
        message: string;
        items?: Array<{
          id: string;
          shortcode: string;
          permalink: string;
          mediaType: 'REEL' | 'IMAGE' | 'CAROUSEL_ALBUM';
          caption: string;
          thumbnailUrl: string;
          publishedAt: string;
        }>;
      };

      const log = await recordSyncLog({
        status: data.status,
        message: data.message,
        syncedCount: data.items?.length || 0,
      });
      setSyncLogs((prev) => [log, ...prev]);

      if (data.ok && data.items && data.items.length > 0) {
        for (const item of data.items) {
          await saveInstagramItem(
            {
              id: `ig-${item.shortcode}`,
              shortcode: item.shortcode,
              permalink: item.permalink,
              mediaType: item.mediaType,
              caption: item.caption,
              thumbnailUrl: item.thumbnailUrl,
              publishedAt: item.publishedAt,
              neighborhood: 'Niterói',
              propertySlug: null,
              featured: false,
              hidden: false,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            currentActorEmail
          );
        }
        await refreshData();
        setNotice({ type: 'ok', text: data.message });
      } else {
        setNotice({ type: 'err', text: data.message });
      }
    } finally {
      setSyncingIg(false);
    }
  };

  const handleExportLeadsCsv = () => {
    const headers = ['Data', 'Nome', 'Telefone', 'E-mail', 'Tipo', 'Imóvel', 'Bairro', 'Mensagem', 'Origem', 'Status'];
    const rows = leads.map((l) => [
      l.createdAt,
      l.name,
      l.phone,
      l.email,
      l.interestType,
      l.propertyTitle || '',
      l.neighborhood || '',
      l.message.replace(/\n/g, ' '),
      l.sourcePath,
      l.status,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leads-icarai-imoveis-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (statusLoading) {
    return (
      <div className="min-h-screen bg-[#0A1622] text-[#F4EFE6] flex items-center justify-center pt-20">
        <p className="text-sm tracking-wider uppercase text-[#F4EFE6]/70">Carregando painel...</p>
      </div>
    );
  }

  // LOGIN SCREEN
  if (!isAuthenticated) {
    const needsClaim = Boolean(serverStatus?.needsClaim);

    return (
      <div className="min-h-screen bg-[#0A1622] text-[#F4EFE6] pt-28 pb-20 px-5 flex items-center justify-center">
        <div className="w-full max-w-md bg-[#10222F] border border-[#F4EFE6]/15 rounded-sm p-7 sm:p-9 space-y-6">
          <div className="space-y-3">
            <BrandLogo variant="light" />
            <div>
              <p className="editorial-kicker text-[#C2A15C] mb-1.5">Área da Corretora</p>
              <h1 className="font-serif-editorial text-2xl sm:text-3xl">
                {needsClaim ? 'Primeiro acesso ao painel' : 'Entrar no painel administrativo'}
              </h1>
              <p className="mt-2 text-xs text-[#F4EFE6]/70 leading-relaxed">
                {needsClaim
                  ? 'As variáveis ADMIN_EMAIL / ADMIN_PASSWORD ainda não foram definidas no servidor. Defina agora o e-mail e a senha iniciais para abrir o painel.'
                  : 'Acesse para gerenciar imóveis, leads, conteúdo editorial, intro do site e uploads via Vercel Blob.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleServerAuthSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs uppercase tracking-wider text-[#F4EFE6]/70 mb-1.5">
                Login (E-mail)
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="username"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="admin@x.com"
                className="w-full h-11 px-3.5 bg-[#0A1622] border border-[#F4EFE6]/20 text-sm text-[#F4EFE6] rounded-sm focus:border-[#C2A15C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-pass" className="block text-xs uppercase tracking-wider text-[#F4EFE6]/70 mb-1.5">
                Senha
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                autoComplete={needsClaim ? 'new-password' : 'current-password'}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 px-3.5 bg-[#0A1622] border border-[#F4EFE6]/20 text-sm text-[#F4EFE6] rounded-sm focus:border-[#C2A15C] focus:outline-none"
              />
            </div>

            {authError && (
              <p role="alert" className="text-xs text-red-400 font-medium">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full min-h-[44px] bg-[#C2A15C] text-[#0A1622] text-xs font-semibold uppercase tracking-[0.14em] rounded-sm hover:bg-[#d2b36f] transition-colors cursor-pointer disabled:opacity-60"
            >
              {authBusy ? 'Entrando...' : needsClaim ? 'Definir e entrar no painel' : 'Entrar'}
            </button>
          </form>

          <div className="pt-4 border-t border-[#F4EFE6]/12 space-y-3">
            <p className="text-[11px] uppercase tracking-wider text-[#F4EFE6]/55 text-center">
              Ou sincronizar direto com Firebase Auth
            </p>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={authBusy}
              className="w-full min-h-[44px] border border-[#F4EFE6]/25 text-[#F4EFE6] text-xs font-medium rounded-sm hover:border-[#C2A15C] transition-colors cursor-pointer"
            >
              Entrar com Google (Firebase Admin)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4EFE6] text-[#14202B] pt-24 pb-20 px-5 sm:px-8 max-w-[1360px] mx-auto">
      {/* Top Admin Header */}
      <div className="pb-6 border-b border-[#14202B]/12 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="editorial-kicker text-[#6B7A83]">Painel Administrativo · Icaraí Imóveis</p>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl mt-1">
            Gestão do site e catálogo
          </h1>
          <p className="text-xs text-[#6B7A83] mt-1">
            Sessão: {currentActorEmail} ·{' '}
            {isFirebaseAdmin ? 'Nuvem Firestore ativa' : 'Modo local + sessão servidor (conecte Google em Diagnóstico para publicar no Firestore)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isFirebaseAdmin && (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="min-h-[40px] px-4 py-2 border border-[#14202B]/25 text-xs font-medium rounded-sm hover:bg-[#0A1622] hover:text-[#F4EFE6] transition-colors cursor-pointer"
            >
              Conectar Google Firebase
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 bg-[#0A1622] text-[#F4EFE6] text-xs font-medium rounded-sm hover:bg-[#10222F] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sair</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="py-4 border-b border-[#14202B]/12 flex flex-wrap gap-2">
        {(
          [
            ['imoveis', `Imóveis (${properties.length})`],
            ['instagram', `Instagram (${instagramMedia.length})`],
            ['leads', `Leads (${leads.length})`],
            ['conteudo', 'Conteúdo & Bairros'],
            ['intro-config', 'Intro & Configurações'],
            ['diagnostico', 'Diagnóstico'],
          ] as Array<[AdminTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`px-4 py-2 text-xs font-medium rounded-sm cursor-pointer transition-colors ${
              activeTab === key
                ? 'bg-[#0A1622] text-[#F4EFE6]'
                : 'bg-[#FBF9F4] border border-[#14202B]/15 text-[#14202B] hover:border-[#0A1622]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {notice && (
        <div
          role="status"
          className={`mt-5 p-4 rounded-sm border text-xs flex items-center justify-between gap-4 ${
            notice.type === 'ok'
              ? 'bg-[#FBF9F4] border-[#C2A15C] text-[#14202B]'
              : 'bg-red-50 border-red-300 text-red-900'
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="underline cursor-pointer">
            Fechar
          </button>
        </div>
      )}

      {/* TAB 1: IMÓVEIS */}
      {activeTab === 'imoveis' && (
        <div className="mt-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-serif-editorial text-2xl">Imóveis cadastrados</h2>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={migratingCapas}
                onClick={handleMigrateCapasToBlob}
                className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 border border-[#14202B]/25 bg-[#FBF9F4] text-[#14202B] text-xs font-medium rounded-sm hover:border-[#0A1622] cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{migratingCapas ? 'Migrando capas...' : 'Enviar capas locais para Vercel Blob'}</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingProperty(createEmptyProperty())}
                className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 bg-[#0A1622] text-[#F4EFE6] text-xs font-semibold uppercase tracking-wider rounded-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Novo imóvel</span>
              </button>
            </div>
          </div>

          {editingProperty && (
            <form
              onSubmit={handleSaveProperty}
              className="p-6 sm:p-8 bg-[#FBF9F4] border border-[#14202B]/20 rounded-sm space-y-5"
            >
              <div className="flex items-center justify-between border-b border-[#14202B]/10 pb-4">
                <h3 className="font-serif-editorial text-xl">
                  {editingProperty.title ? `Editar: ${editingProperty.title}` : 'Cadastrar novo imóvel'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingProperty(null)}
                  className="text-xs underline cursor-pointer"
                >
                  Cancelar
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    Título público *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProperty.title}
                    onChange={(e) => setEditingProperty({ ...editingProperty, title: e.target.value })}
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    Edifício
                  </label>
                  <input
                    type="text"
                    value={editingProperty.building}
                    onChange={(e) => setEditingProperty({ ...editingProperty, building: e.target.value })}
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    Rua / Endereço
                  </label>
                  <input
                    type="text"
                    value={editingProperty.street}
                    onChange={(e) => setEditingProperty({ ...editingProperty, street: e.target.value })}
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    Bairro *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProperty.neighborhood}
                    onChange={(e) => setEditingProperty({ ...editingProperty, neighborhood: e.target.value })}
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    Tipo
                  </label>
                  <select
                    value={editingProperty.type}
                    onChange={(e) =>
                      setEditingProperty({ ...editingProperty, type: e.target.value as PropertyType })
                    }
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  >
                    <option value="Apartamento">Apartamento</option>
                    <option value="Cobertura">Cobertura</option>
                    <option value="Casa">Casa</option>
                    <option value="Chácara / Casa">Chácara / Casa</option>
                    <option value="Comercial">Comercial</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    Status
                  </label>
                  <select
                    value={editingProperty.status}
                    onChange={(e) =>
                      setEditingProperty({ ...editingProperty, status: e.target.value as PropertyStatus })
                    }
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  >
                    <option value="Disponível">Disponível</option>
                    <option value="Verificar disponibilidade">Verificar disponibilidade</option>
                    <option value="Vendido">Vendido</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    Valor (R$)
                  </label>
                  <input
                    type="number"
                    value={editingProperty.price ?? ''}
                    onChange={(e) =>
                      setEditingProperty({
                        ...editingProperty,
                        price: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    placeholder="Consulte"
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    Área (m²)
                  </label>
                  <input
                    type="number"
                    value={editingProperty.areaM2 ?? ''}
                    onChange={(e) =>
                      setEditingProperty({
                        ...editingProperty,
                        areaM2: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    Quartos
                  </label>
                  <input
                    type="number"
                    value={editingProperty.bedrooms ?? ''}
                    onChange={(e) =>
                      setEditingProperty({
                        ...editingProperty,
                        bedrooms: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    Suítes
                  </label>
                  <input
                    type="number"
                    value={editingProperty.suites ?? ''}
                    onChange={(e) =>
                      setEditingProperty({
                        ...editingProperty,
                        suites: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    Vagas
                  </label>
                  <input
                    type="number"
                    value={editingProperty.parking ?? ''}
                    onChange={(e) =>
                      setEditingProperty({
                        ...editingProperty,
                        parking: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    Condomínio
                  </label>
                  <input
                    type="number"
                    value={editingProperty.condoFee ?? ''}
                    onChange={(e) =>
                      setEditingProperty({
                        ...editingProperty,
                        condoFee: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    Ordem
                  </label>
                  <input
                    type="number"
                    value={editingProperty.order}
                    onChange={(e) =>
                      setEditingProperty({
                        ...editingProperty,
                        order: Number(e.target.value) || 1,
                      })
                    }
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    Código do imóvel (ex: AP4397)
                  </label>
                  <input
                    type="text"
                    value={editingProperty.code ?? ''}
                    onChange={(e) =>
                      setEditingProperty({
                        ...editingProperty,
                        code: e.target.value.trim() || null,
                      })
                    }
                    placeholder="Opcional"
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    Texto especial de preço (opcional)
                  </label>
                  <input
                    type="text"
                    value={editingProperty.priceText ?? ''}
                    onChange={(e) =>
                      setEditingProperty({
                        ...editingProperty,
                        priceText: e.target.value || null,
                      })
                    }
                    placeholder="Ex: R$ 990.000 (avaliada em R$ 1.500.000)"
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    Data da publicação (YYYY-MM-DD)
                  </label>
                  <input
                    type="text"
                    value={editingProperty.publishedDate ?? ''}
                    onChange={(e) =>
                      setEditingProperty({
                        ...editingProperty,
                        publishedDate: e.target.value.trim() || null,
                      })
                    }
                    placeholder="2026-12-03"
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    URL do post/Reel no Instagram (@icarai.imoveis) *
                  </label>
                  <input
                    type="url"
                    required
                    value={editingProperty.instagramUrl}
                    onChange={(e) => setEditingProperty({ ...editingProperty, instagramUrl: e.target.value })}
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
                <div className="flex items-end gap-4 pb-1">
                  <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProperty.featured}
                      onChange={(e) =>
                        setEditingProperty({ ...editingProperty, featured: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#C2A15C]"
                    />
                    <span>Destacar na Home</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    Legenda original do Instagram (preservada)
                  </label>
                  <textarea
                    rows={4}
                    value={editingProperty.descriptionOriginal}
                    onChange={(e) =>
                      setEditingProperty({ ...editingProperty, descriptionOriginal: e.target.value })
                    }
                    className="w-full p-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                    Notas de verificação interna (separadas por linha)
                  </label>
                  <textarea
                    rows={4}
                    value={editingProperty.verifyFlags.join('\n')}
                    onChange={(e) =>
                      setEditingProperty({
                        ...editingProperty,
                        verifyFlags: e.target.value
                          .split('\n')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="VERIFICAR: ..."
                    className="w-full p-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
              </div>

              {/* Vercel Blob Photo Upload */}
              <div className="pt-3 border-t border-[#14202B]/10 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#14202B]">
                      Fotos do imóvel (Storage Vercel Blob)
                    </p>
                    <p className="text-xs text-[#6B7A83]">
                      As imagens são convertidas para WebP e enviadas diretamente para o Vercel Blob.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 bg-[#0A1622] text-[#F4EFE6] text-xs font-medium rounded-sm cursor-pointer">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{uploadingPhotos ? 'Enviando...' : 'Enviar fotos (Vercel Blob)'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      multiple
                      disabled={uploadingPhotos}
                      onChange={(e) => handlePhotoUpload(e.target.files)}
                      className="sr-only"
                    />
                  </label>
                </div>

                {editingProperty.media.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {editingProperty.media.map((m, idx) => (
                      <div key={`${m.url}-${idx}`} className="relative border border-[#14202B]/15 rounded-sm overflow-hidden bg-white">
                        <img src={m.url} alt={m.alt} className="w-full h-28 object-cover" />
                        <div className="p-2 flex items-center justify-between text-[11px]">
                          <span>{m.isCover ? 'Capa' : `Foto ${idx + 1}`}</span>
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(idx)}
                            className="text-red-700 hover:underline cursor-pointer"
                          >
                            Remover
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Vercel Blob Video Preview Upload */}
                <div className="pt-4 border-t border-[#14202B]/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#14202B]">
                        Vídeo do card & página do imóvel (MP4/WebM via Vercel Blob)
                      </p>
                      <p className="text-xs text-[#6B7A83]">
                        Reproduz automaticamente ao passar o cursor no card e na vitrine da página do imóvel.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 bg-[#0A1622] text-[#F4EFE6] text-xs font-medium rounded-sm cursor-pointer">
                      <Film className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{uploadingPropertyVideo ? 'Enviando vídeo...' : 'Enviar vídeo (Vercel Blob)'}</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm"
                        disabled={uploadingPropertyVideo}
                        onChange={(e) => handlePropertyVideoUpload(e.target.files)}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                        URL da foto de capa/preview
                      </label>
                      <input
                        type="text"
                        value={editingProperty.previewImageUrl || ''}
                        onChange={(e) =>
                          setEditingProperty({
                            ...editingProperty,
                            previewImageUrl: e.target.value.trim() || null,
                          })
                        }
                        placeholder="/images/cards/praia-predios.jpg"
                        className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-xs rounded-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-[#6B7A83] mb-1">
                        URL do vídeo de tour/preview
                      </label>
                      <input
                        type="text"
                        value={editingProperty.previewVideoUrl || ''}
                        onChange={(e) =>
                          setEditingProperty({
                            ...editingProperty,
                            previewVideoUrl: e.target.value.trim() || null,
                          })
                        }
                        placeholder="/videos/clips/orla-icarai.mp4"
                        className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-xs rounded-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="submit"
                  disabled={savingProperty}
                  className="inline-flex items-center gap-2 min-h-[42px] px-6 py-2 bg-[#C2A15C] text-[#0A1622] text-xs font-semibold uppercase tracking-wider rounded-sm cursor-pointer"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>{savingProperty ? 'Salvando...' : 'Salvar imóvel'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Properties table */}
          <div className="space-y-3">
            {properties.map((p) => {
              const thumbUrl =
                p.media.find((m) => m.isCover)?.url || p.media[0]?.url || p.previewImageUrl || null;
              return (
              <div
                key={p.id}
                className="p-5 bg-[#FBF9F4] border border-[#14202B]/12 rounded-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  {thumbUrl && (
                    <img
                      src={thumbUrl}
                      alt={p.title}
                      className="w-16 h-20 object-cover rounded-sm border border-[#14202B]/12 shrink-0 bg-[#EAE3D5]"
                    />
                  )}
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7A83]">
                      <span>#{p.order}</span>
                      {p.code && (
                        <>
                          <span>·</span>
                          <span className="uppercase font-medium text-[#14202B]">Cód. {p.code}</span>
                        </>
                      )}
                      <span>·</span>
                      <span>{p.neighborhood}</span>
                      <span>·</span>
                      <span className="font-medium text-[#14202B]">{p.status}</span>
                      <span>·</span>
                      <span className="tabular-nums font-medium text-[#14202B]">
                        {formatPropertyPrice(p.price, p.priceText)}
                      </span>
                    </div>
                    <h3 className="font-serif-editorial text-lg text-[#14202B]">{p.title}</h3>
                    {p.verifyFlags.length > 0 && (
                      <p className="text-xs text-amber-800 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{p.verifyFlags.join(' | ')}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <a
                    href={p.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-2 border border-[#14202B]/15 text-xs rounded-sm hover:border-[#0A1622]"
                  >
                    <span>Reel</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setEditingProperty(p)}
                    className="px-4 py-2 bg-[#0A1622] text-[#F4EFE6] text-xs font-medium rounded-sm cursor-pointer"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProperty(p.id)}
                    aria-label={`Excluir ${p.title}`}
                    className="p-2 border border-red-300 text-red-700 rounded-sm hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: INSTAGRAM */}
      {activeTab === 'instagram' && (
        <div className="mt-8 space-y-6">
          <div className="p-6 bg-[#FBF9F4] border border-[#14202B]/15 rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="editorial-kicker text-[#6B7A83]">Meta / Instagram Graph API</p>
              <h2 className="font-serif-editorial text-xl">
                Status:{' '}
                {serverStatus?.instagram.connected
                  ? 'Conectado (@icarai.imoveis)'
                  : 'Aguardando conexão oficial'}
              </h2>
              <p className="text-xs text-[#6B7A83]">{serverStatus?.instagram.message}</p>
            </div>

            <button
              type="button"
              onClick={handleSyncInstagram}
              disabled={syncingIg}
              className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 bg-[#0A1622] text-[#F4EFE6] text-xs font-semibold uppercase tracking-wider rounded-sm cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${syncingIg ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>{syncingIg ? 'Sincronizando...' : 'Sincronizar agora'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {instagramMedia.map((item: InstagramMediaItem) => (
              <div
                key={item.id}
                className="p-5 bg-[#FBF9F4] border border-[#14202B]/12 rounded-sm flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#6B7A83]">
                    <span>{item.mediaType} · {item.neighborhood}</span>
                    <span>{item.hidden ? 'Oculto no site' : 'Visível no site'}</span>
                  </div>
                  <p className="text-sm text-[#14202B]/85">{item.caption}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#14202B]/10">
                  <button
                    type="button"
                    onClick={async () => {
                      await saveInstagramItem({ ...item, featured: !item.featured }, currentActorEmail);
                      await refreshData();
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-sm border cursor-pointer ${
                      item.featured
                        ? 'bg-[#C2A15C] text-[#0A1622] border-[#C2A15C]'
                        : 'border-[#14202B]/20 text-[#14202B]'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{item.featured ? 'Em destaque' : 'Destacar'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      await saveInstagramItem({ ...item, hidden: !item.hidden }, currentActorEmail);
                      await refreshData();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-sm border border-[#14202B]/20 cursor-pointer"
                  >
                    {item.hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{item.hidden ? 'Reativar' : 'Ocultar'}</span>
                  </button>

                  <a
                    href={item.permalink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-auto inline-flex items-center gap-1 text-xs underline"
                  >
                    <span>Abrir post</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ))}
          </div>

          {syncLogs.length > 0 && (
            <div className="p-5 bg-[#FBF9F4] border border-[#14202B]/12 rounded-sm space-y-2">
              <p className="editorial-kicker text-[#6B7A83]">Logs de sincronização</p>
              {syncLogs.slice(0, 8).map((log) => (
                <p key={log.id} className="text-xs text-[#14202B]/80 tabular-nums">
                  [{log.createdAt.slice(0, 19).replace('T', ' ')}] {log.status}: {log.message}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LEADS */}
      {activeTab === 'leads' && (
        <div className="mt-8 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-serif-editorial text-2xl">Leads recebidos</h2>
            <button
              type="button"
              onClick={handleExportLeadsCsv}
              disabled={leads.length === 0}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 border border-[#14202B]/20 text-xs font-medium rounded-sm cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Exportar CSV</span>
            </button>
          </div>

          {leads.length === 0 ? (
            <p className="p-8 bg-[#FBF9F4] border border-[#14202B]/12 text-sm text-[#6B7A83]">
              Nenhum lead enviado pelos formulários do site ainda.
            </p>
          ) : (
            <div className="space-y-3">
              {leads.map((lead) => (
                <div
                  key={lead.id}
                  className="p-5 bg-[#FBF9F4] border border-[#14202B]/12 rounded-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7A83] tabular-nums">
                      <span>{lead.createdAt.slice(0, 16).replace('T', ' ')}</span>
                      <span>·</span>
                      <span className="uppercase">{lead.interestType}</span>
                      <span>·</span>
                      <span>Origem: {lead.sourcePath}</span>
                    </div>
                    <p className="font-medium text-base text-[#14202B]">
                      {lead.name} — {lead.phone}
                      {lead.email ? ` (${lead.email})` : ''}
                    </p>
                    {lead.propertyTitle && (
                      <p className="text-xs text-[#6B7A83]">Imóvel: {lead.propertyTitle}</p>
                    )}
                    <p className="text-sm text-[#14202B]/80">{lead.message}</p>
                  </div>

                  <select
                    aria-label={`Status do lead ${lead.name}`}
                    value={lead.status}
                    onChange={async (e) => {
                      const next = e.target.value as Lead['status'];
                      await updateLeadStatus(lead, next);
                      setLeads((prev) => prev.map((l) => (l.id === lead.id ? { ...l, status: next } : l)));
                    }}
                    className="h-10 px-3 bg-white border border-[#14202B]/20 text-xs font-medium rounded-sm shrink-0"
                  >
                    <option value="new">Novo</option>
                    <option value="contacted">Atendido</option>
                    <option value="archived">Arquivado</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: CONTEÚDO & BAIRROS */}
      {activeTab === 'conteudo' && (
        <div className="mt-8 space-y-8">
          <div className="space-y-4">
            <h2 className="font-serif-editorial text-2xl">Páginas editoriais e SEO</h2>
            {pagesDraft.map((pg, idx) => (
              <div key={pg.id} className="p-6 bg-[#FBF9F4] border border-[#14202B]/12 rounded-sm space-y-3">
                <h3 className="font-serif-editorial text-xl">{pg.title}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] uppercase text-[#6B7A83] mb-1">Título SEO</label>
                    <input
                      type="text"
                      value={pg.seoTitle}
                      onChange={(e) => {
                        const copy = [...pagesDraft];
                        copy[idx] = { ...pg, seoTitle: e.target.value };
                        setPagesDraft(copy);
                      }}
                      className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase text-[#6B7A83] mb-1">Headline</label>
                    <input
                      type="text"
                      value={pg.headline}
                      onChange={(e) => {
                        const copy = [...pagesDraft];
                        copy[idx] = { ...pg, headline: e.target.value };
                        setPagesDraft(copy);
                      }}
                      className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] uppercase text-[#6B7A83] mb-1">Subtítulo</label>
                  <input
                    type="text"
                    value={pg.subheadline}
                    onChange={(e) => {
                      const copy = [...pagesDraft];
                      copy[idx] = { ...pg, subheadline: e.target.value };
                      setPagesDraft(copy);
                    }}
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase text-[#6B7A83] mb-1">Texto</label>
                  <textarea
                    rows={3}
                    value={pg.body}
                    onChange={(e) => {
                      const copy = [...pagesDraft];
                      copy[idx] = { ...pg, body: e.target.value };
                      setPagesDraft(copy);
                    }}
                    className="w-full p-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await saveSitePage(pg, currentActorEmail);
                    await refreshData();
                    setNotice({ type: 'ok', text: `Página "${pg.title}" atualizada.` });
                  }}
                  className="px-4 py-2 bg-[#0A1622] text-[#F4EFE6] text-xs font-medium rounded-sm cursor-pointer"
                >
                  Salvar página
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            <h2 className="font-serif-editorial text-2xl">Textos dos bairros</h2>
            {neighborhoodDraft.map((n, idx) => (
              <div key={n.id} className="p-6 bg-[#FBF9F4] border border-[#14202B]/12 rounded-sm space-y-3">
                <h3 className="font-serif-editorial text-xl">{n.name}</h3>
                <input
                  type="text"
                  value={n.summary}
                  onChange={(e) => {
                    const copy = [...neighborhoodDraft];
                    copy[idx] = { ...n, summary: e.target.value };
                    setNeighborhoodDraft(copy);
                  }}
                  className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                />
                <textarea
                  rows={3}
                  value={n.editorialText}
                  onChange={(e) => {
                    const copy = [...neighborhoodDraft];
                    copy[idx] = { ...n, editorialText: e.target.value };
                    setNeighborhoodDraft(copy);
                  }}
                  className="w-full p-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await saveNeighborhoodGuide(n, currentActorEmail);
                    await refreshData();
                    setNotice({ type: 'ok', text: `Bairro "${n.name}" salvo.` });
                  }}
                  className="px-4 py-2 bg-[#0A1622] text-[#F4EFE6] text-xs font-medium rounded-sm cursor-pointer"
                >
                  Salvar bairro
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: INTRO DO SITE & CONFIGURAÇÕES */}
      {activeTab === 'intro-config' && (
        <form onSubmit={handleSaveSettings} className="mt-8 space-y-8">
          {/* Intro do site (2A.6) */}
          <div className="p-6 sm:p-8 bg-[#FBF9F4] border border-[#14202B]/15 rounded-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="editorial-kicker text-[#6B7A83]">Seção 2A.6 · Abertura de cinema</p>
                <h2 className="font-serif-editorial text-2xl">Intro do site</h2>
                <p className="text-xs text-[#6B7A83] mt-1">
                  Arquivo padrão: /videos/intro-icarai-imoveis.mp4 · 30s · 478×850 (9:16) · H.264 · sem áudio
                </p>
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsDraft.introEnabled}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, introEnabled: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#C2A15C]"
                />
                <span>Ativar abertura cinematográfica</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-4 aspect-[9/16] max-h-[320px] bg-[#0A1622] rounded-sm overflow-hidden">
                <video
                  src={settingsDraft.introVideoUrl}
                  poster={settingsDraft.introPosterUrl}
                  controls
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="md:col-span-8 space-y-4">
                <div>
                  <label className="block text-[11px] uppercase text-[#6B7A83] mb-1">
                    URL atual do vídeo de intro
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.introVideoUrl}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, introVideoUrl: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                  />
                </div>

                <label className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 bg-[#0A1622] text-[#F4EFE6] text-xs font-medium rounded-sm cursor-pointer">
                  <Film className="w-4 h-4" aria-hidden="true" />
                  <span>{uploadingIntro ? 'Enviando vídeo...' : 'Substituir vídeo via Vercel Blob'}</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    disabled={uploadingIntro}
                    onChange={(e) => handleIntroVideoUpload(e.target.files)}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Configurações Institucionais */}
          <div className="p-6 sm:p-8 bg-[#FBF9F4] border border-[#14202B]/15 rounded-sm space-y-5">
            <h2 className="font-serif-editorial text-2xl">Dados da marca e contatos confirmados</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] uppercase text-[#6B7A83] mb-1">Nome da marca</label>
                <input
                  type="text"
                  value={settingsDraft.brandName}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, brandName: e.target.value })}
                  className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase text-[#6B7A83] mb-1">Corretora</label>
                <input
                  type="text"
                  value={settingsDraft.brokerName}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, brokerName: e.target.value })}
                  className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase text-[#6B7A83] mb-1">WhatsApp oficial (DDI+DDD+Número)</label>
                <input
                  type="text"
                  value={settingsDraft.whatsappNumber}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })
                  }
                  className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase text-[#6B7A83] mb-1">
                  E-mail ({settingsDraft.emailConfirmed ? 'Confirmado' : 'E-mail a reconfirmar pela administradora'})
                </label>
                <input
                  type="email"
                  value={settingsDraft.email}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, email: e.target.value })}
                  className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                />
                <label className="mt-1.5 inline-flex items-center gap-2 text-xs text-[#6B7A83] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settingsDraft.emailConfirmed}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, emailConfirmed: e.target.checked })
                    }
                    className="accent-[#C2A15C]"
                  />
                  <span>E-mail reconfirmado pela administradora</span>
                </label>
              </div>
              <div>
                <label className="block text-[11px] uppercase text-[#6B7A83] mb-1">
                  CRECI (vazio até preenchimento oficial)
                </label>
                <input
                  type="text"
                  value={settingsDraft.creci}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, creci: e.target.value })}
                  placeholder="Não exibir até preencher"
                  className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase text-[#6B7A83] mb-1">
                  Horário de atendimento (opcional)
                </label>
                <input
                  type="text"
                  value={settingsDraft.businessHours}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, businessHours: e.target.value })
                  }
                  placeholder="Omitido no site até preencher"
                  className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase text-[#6B7A83] mb-1">
                Endereço físico do escritório (opcional)
              </label>
              <input
                type="text"
                value={settingsDraft.officeAddress}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, officeAddress: e.target.value })
                }
                placeholder="Omitido no site público até confirmação"
                className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase text-[#6B7A83] mb-1">Slogan oficial</label>
              <input
                type="text"
                value={settingsDraft.slogan}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, slogan: e.target.value })}
                className="w-full h-10 px-3 bg-white border border-[#14202B]/20 text-sm rounded-sm"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 bg-[#0A1622] text-[#F4EFE6] text-xs font-semibold uppercase tracking-wider rounded-sm cursor-pointer"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Salvar configurações</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 6: DIAGNÓSTICO */}
      {activeTab === 'diagnostico' && (
        <div className="mt-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-6 bg-[#FBF9F4] border border-[#14202B]/15 rounded-sm space-y-2">
              <p className="editorial-kicker text-[#6B7A83]">Firebase / Firestore</p>
              <p className="font-serif-editorial text-xl flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-700" aria-hidden="true" />
                <span>Projeto isolado provisionado</span>
              </p>
              <p className="text-xs text-[#6B7A83]">
                {isFirebaseAdmin
                  ? `Conectado como ${firebaseUser?.email} com escrita direta no Firestore.`
                  : 'Sessão via painel admin ativa. Para gravar alterações na nuvem Firestore, clique em "Conectar Google Firebase".'}
              </p>
              {isFirebaseAdmin && (
                <button
                  type="button"
                  disabled={seedingCloud}
                  onClick={async () => {
                    setSeedingCloud(true);
                    const r = await seedFirestoreIfEmpty(currentActorEmail);
                    await refreshData();
                    setSeedingCloud(false);
                    setNotice({
                      type: 'ok',
                      text: r.seeded
                        ? `${r.count} documentos gravados no Firestore.`
                        : 'Firestore já possui os documentos iniciais.',
                    });
                  }}
                  className="mt-2 px-4 py-2 bg-[#0A1622] text-[#F4EFE6] text-xs rounded-sm cursor-pointer"
                >
                  {seedingCloud ? 'Sincronizando...' : 'Garantir seed inicial no Firestore'}
                </button>
              )}
            </div>

            <div className="p-6 bg-[#FBF9F4] border border-[#14202B]/15 rounded-sm space-y-2">
              <p className="editorial-kicker text-[#6B7A83]">Storage Vercel Blob</p>
              <p className="font-serif-editorial text-xl">
                {serverStatus?.blobConfigured ? 'Conectado' : 'Aguardando token'}
              </p>
              <p className="text-xs text-[#6B7A83]">
                {serverStatus?.blobConfigured
                  ? 'BLOB_READ_WRITE_TOKEN ativo no servidor. Todos os uploads vão para o Vercel Blob.'
                  : 'Defina BLOB_READ_WRITE_TOKEN no Vercel (Storage -> Blob) para uploads persistentes em nuvem.'}
              </p>
            </div>

            <div className="p-6 bg-[#FBF9F4] border border-[#14202B]/15 rounded-sm space-y-2">
              <p className="editorial-kicker text-[#6B7A83]">Instagram Graph API</p>
              <p className="font-serif-editorial text-xl">
                {serverStatus?.instagram.connected ? 'Conectado' : 'Aguardando conexão oficial'}
              </p>
              <p className="text-xs text-[#6B7A83]">
                {serverStatus?.instagram.message}
              </p>
            </div>
          </div>

          <div className="p-6 bg-[#FBF9F4] border border-[#14202B]/15 rounded-sm space-y-3">
            <h3 className="font-serif-editorial text-xl">Pendências de confirmação da administradora</h3>
            <ul className="space-y-2 text-sm text-[#14202B]/85">
              <li>• E-mail <strong>{settings.email}</strong>: {settings.emailConfirmed ? 'Confirmado' : 'Marcar confirmação após validar grafia'}</li>
              <li>• CRECI: {settings.creci || 'Não exibido no site público até preenchimento'}</li>
              <li>• Endereço físico e horário: {settings.officeAddress || 'Omitidos até preenchimento'}</li>
              <li>
                • Imóveis com selo VERIFICAR: {properties.filter((p) => p.verifyFlags.length > 0).length} imóveis da base inicial possuem pontos de conferência antes de exibir números finais.
              </li>
            </ul>
          </div>

          <div className="p-6 bg-[#0A1622] text-[#F4EFE6] rounded-sm space-y-2 text-xs">
            <p className="editorial-kicker text-[#C2A15C]">Variáveis de ambiente na Vercel</p>
            <p className="text-[#F4EFE6]/75">
              Configure no painel da Vercel (Settings → Environment Variables):
            </p>
            <ul className="space-y-1 font-mono text-[#F4EFE6]/90 pt-1">
              <li>ADMIN_EMAIL=admin@x.com</li>
              <li>ADMIN_PASSWORD=admin4321</li>
              <li>BLOB_READ_WRITE_TOKEN=... (criado automaticamente ao vincular Vercel Blob)</li>
              <li>INSTAGRAM_ACCESS_TOKEN=... (opcional, Meta Graph API)</li>
              <li>INSTAGRAM_USER_ID=... (opcional, Meta Graph API)</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
