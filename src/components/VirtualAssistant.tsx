import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Send, X } from 'lucide-react';
import { useSiteData } from '../context/SiteContext';
import { buildWhatsAppUrl, formatCurrencyBRL } from '../lib/whatsapp';
import { InstagramOfficialIcon, WhatsAppOfficialIcon } from './SocialIcons';

const ASSISTANT_NAME = 'Clara';
const ASSISTANT_AVATAR = '/images/clara-avatar.jpg';
const INSTAGRAM_URL = 'https://www.instagram.com/icarai.imoveis/';

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  links?: Array<{ label: string; to: string }>;
  whatsappContext?: string;
}

const QUICK_PROMPTS = [
  'Quais bairros vocês atendem?',
  'Imóveis frente mar em Icaraí',
  'Como agendar uma visita?',
  'Quero vender meu imóvel',
];

export function VirtualAssistant() {
  const { properties, settings } = useSiteData();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [footerVisible, setFooterVisible] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: `Olá! Eu sou a ${ASSISTANT_NAME}, assistente da ${settings.brandName}. Posso tirar dúvidas rápidas sobre bairros de Niterói, imóveis publicados ou encaminhar você direto para a corretora Luzanira Campos no WhatsApp e no Instagram.`,
      whatsappContext: 'Olá Luzanira, vim pelo atendimento da Clara no site da Icaraí Imóveis.',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const footer = document.querySelector('footer');
    if (!footer) return;
    const observer = new IntersectionObserver(
      ([entry]) => setFooterVisible(entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, [location.pathname]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  if (location.pathname.startsWith('/admin')) return null;

  const isPropertyPage = location.pathname.startsWith('/imoveis/');

  const buildReply = (rawQuestion: string): ChatMessage => {
    const q = rawQuestion
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    // 1. Vender / anunciar imóvel
    if (q.includes('vender') || q.includes('anunciar') || q.includes('avaliar') || q.includes('proprietario')) {
      return {
        id: `a-${Date.now()}`,
        sender: 'assistant',
        text: 'Fazemos a apresentação pessoal e em vídeo do seu imóvel em Niterói diretamente para os seguidores do @icarai.imoveis e carteira de compradores. Você pode preencher os dados na página "Vender" ou falar direto com a Luzanira no WhatsApp.',
        links: [{ label: 'Ir para página de anúncio', to: '/vender' }],
        whatsappContext: 'Olá Luzanira, tenho um imóvel em Niterói e gostaria de conversar sobre venda.',
      };
    }

    // 2. Agendar visita / contato / horario / telefone
    if (
      q.includes('visita') ||
      q.includes('agendar') ||
      q.includes('telefone') ||
      q.includes('whatsapp') ||
      q.includes('contato') ||
      q.includes('falar')
    ) {
      return {
        id: `a-${Date.now()}`,
        sender: 'assistant',
        text: 'As visitas são combinadas pessoalmente com Luzanira Campos, que confirma disponibilidade atualizada e acompanha você no imóvel. Clique abaixo para abrir o WhatsApp oficial ou conferir nossos tours em vídeo no Instagram.',
        whatsappContext: 'Olá Luzanira, gostaria de agendar uma visita a um imóvel em Niterói.',
      };
    }

    // 3. Instagram / redes sociais / reels
    if (q.includes('instagram') || q.includes('reel') || q.includes('video') || q.includes('rede')) {
      return {
        id: `a-${Date.now()}`,
        sender: 'assistant',
        text: `Nosso perfil oficial é o ${settings.instagramHandle}, onde Luzanira apresenta tours completos de apartamentos, casas e frente mar em Niterói. Clique abaixo para abrir nosso Instagram ou ver a galeria no site.`,
        links: [{ label: 'Ver Reels no site', to: '/instagram' }],
        whatsappContext: 'Olá Luzanira, vi os Reels no Instagram @icarai.imoveis e quero mais informações.',
      };
    }

    // 4. Bairros de atuação
    if (q.includes('bairro') || q.includes('onde') || q.includes('regiao') || q.includes('niteroi')) {
      return {
        id: `a-${Date.now()}`,
        sender: 'assistant',
        text: 'Atuamos principalmente em Icaraí, Jardim Icaraí, Charitas, São Francisco, Ingá e Piratininga (Região Oceânica). Quer explorar os imóveis disponíveis por bairro ou falar com a Luzanira?',
        links: [
          { label: 'Explorar imóveis', to: '/imoveis' },
          { label: 'Guia de Icaraí', to: '/bairros/icarai' },
        ],
        whatsappContext: 'Olá Luzanira, procuro imóvel em Niterói e gostaria de opções por bairro.',
      };
    }

    // 5. Busca por frente mar / bairro específico / número de quartos
    const neighborhoodHit = ['icarai', 'jardim', 'charitas', 'piratininga', 'sao francisco', 'inga'].find((b) =>
      q.includes(b)
    );
    const wantsSea = q.includes('frente mar') || q.includes('praia') || q.includes('mar') || q.includes('vista');
    const wants4Bed = q.includes('4') || q.includes('quatro');
    const wants3Bed = q.includes('3') || q.includes('tres');
    const wants2Bed = q.includes('2') || q.includes('dois');

    const matches = properties.filter((p) => {
      if (neighborhoodHit && !p.neighborhood.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(neighborhoodHit)) {
        return false;
      }
      if (wantsSea) {
        const hay = `${p.title} ${p.features.join(' ')} ${p.descriptionOriginal}`.toLowerCase();
        if (!hay.includes('mar') && !hay.includes('praia')) return false;
      }
      if (wants4Bed && (p.bedrooms ?? 0) < 4) return false;
      if (wants3Bed && (p.bedrooms ?? 0) < 3) return false;
      if (wants2Bed && (p.bedrooms ?? 0) < 2) return false;
      return true;
    });

    if ((neighborhoodHit || wantsSea || wants4Bed || wants3Bed || wants2Bed || q.includes('imovel') || q.includes('apartamento') || q.includes('casa')) && matches.length > 0) {
      const top = matches.slice(0, 2);
      const summary = top
        .map((p) => `• ${p.title} (${formatCurrencyBRL(p.price)})`)
        .join('\n');
      return {
        id: `a-${Date.now()}`,
        sender: 'assistant',
        text: `Encontrei ${matches.length} ${matches.length === 1 ? 'opção' : 'opções'} no nosso catálogo que combinam com o que você citou:\n${summary}\n\nQuer abrir a ficha completa ou falar direto com Luzanira no WhatsApp?`,
        links: top.map((p) => ({ label: `Ver ${p.neighborhood}: ${p.title.slice(0, 26)}...`, to: `/imoveis/${p.slug}` })),
        whatsappContext: `Olá Luzanira, perguntei à Clara sobre "${rawQuestion}" e quero confirmar opções disponíveis.`,
      };
    }

    // 6. Sobre Luzanira / corretora
    if (q.includes('luzanira') || q.includes('corretora') || q.includes('quem')) {
      return {
        id: `a-${Date.now()}`,
        sender: 'assistant',
        text: `Luzanira Campos conduz pessoalmente os tours do ${settings.instagramHandle} e atende cada cliente diretamente pelo WhatsApp. Você pode conhecer a história dela ou chamá-la agora mesmo.`,
        links: [{ label: 'Sobre a corretora', to: '/a-corretora' }],
        whatsappContext: 'Olá Luzanira, gostaria de conversar sobre imóveis em Niterói.',
      };
    }

    // Fallback amigável sempre direcionando às redes sociais e catálogo
    return {
      id: `a-${Date.now()}`,
      sender: 'assistant',
      text: `Entendi! Para confirmar valores atualizados, disponibilidade exata e detalhes da planta, o caminho mais rápido é falar diretamente com Luzanira Campos no WhatsApp ou acompanhar os tours no ${settings.instagramHandle}.`,
      links: [{ label: 'Ver todos os imóveis', to: '/imoveis' }],
      whatsappContext: `Olá Luzanira, estou no site e perguntei: "${rawQuestion}". Pode me ajudar?`,
    };
  };

  const sendMessage = (text: string) => {
    const clean = text.trim();
    if (!clean) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: clean,
    };
    const assistantMsg = buildReply(clean);

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInputValue('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(inputValue);
  };

  return (
    <div
      className={`fixed z-30 left-4 sm:left-5 ${
        isPropertyPage ? 'bottom-20 md:bottom-5' : 'bottom-5'
      } transition-all duration-300 ${
        footerVisible && !open ? 'opacity-0 pointer-events-none translate-y-3' : 'opacity-100 translate-y-0'
      }`}
    >
      {/* Janela de conversa aberta */}
      {open ? (
        <section
          role="dialog"
          aria-label={`Assistente virtual ${ASSISTANT_NAME}`}
          className="w-[calc(100vw-2rem)] sm:w-[375px] max-h-[76vh] bg-[#FBF9F4] text-[#14202B] border border-[#14202B]/18 rounded-md shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Cabeçalho humanizado */}
          <header className="bg-[#0A1622] text-[#F4EFE6] px-4 py-3.5 flex items-center justify-between gap-3 border-b border-[#C2A15C]/30">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <img
                  src={ASSISTANT_AVATAR}
                  alt={`${ASSISTANT_NAME}, assistente virtual da Icaraí Imóveis`}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full object-cover object-top border border-[#C2A15C]"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#25D366] ring-2 ring-[#0A1622]"
                />
              </div>
              <div className="min-w-0">
                <p className="font-serif-editorial text-base leading-tight text-[#F4EFE6]">
                  {ASSISTANT_NAME}
                </p>
                <p className="text-[11px] text-[#C2A15C] truncate">
                  Assistente · Icaraí Imóveis
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar atendimento da Clara"
              className="w-9 h-9 inline-flex items-center justify-center rounded-sm text-[#F4EFE6]/75 hover:text-[#F4EFE6] hover:bg-[#10222F] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </header>

          {/* Lista de mensagens */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#F4EFE6]/65 max-h-[340px]"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] px-3.5 py-2.5 rounded-sm text-xs sm:text-[13px] leading-relaxed whitespace-pre-line ${
                    m.sender === 'user'
                      ? 'bg-[#0A1622] text-[#F4EFE6]'
                      : 'bg-white border border-[#14202B]/12 text-[#14202B]'
                  }`}
                >
                  {m.text}
                </div>

                {m.sender === 'assistant' && (m.links?.length || m.whatsappContext) && (
                  <div className="mt-2 flex flex-wrap gap-1.5 max-w-[92%]">
                    {m.links?.map((lnk) => (
                      <Link
                        key={lnk.to}
                        to={lnk.to}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#FBF9F4] border border-[#14202B]/18 text-[11px] font-medium text-[#14202B] rounded-sm hover:border-[#0A1622]"
                      >
                        <span>{lnk.label}</span>
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </Link>
                    ))}

                    {m.whatsappContext && (
                      <>
                        <a
                          href={buildWhatsAppUrl(m.whatsappContext, settings.whatsappNumber)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#25D366] text-white text-[11px] font-semibold rounded-sm hover:bg-[#1ebe5d]"
                        >
                          <WhatsAppOfficialIcon className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                        <a
                          href={INSTAGRAM_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-white text-[11px] font-semibold rounded-sm"
                          style={{
                            background:
                              'linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)',
                          }}
                        >
                          <InstagramOfficialIcon className="w-3.5 h-3.5" />
                          <span>Instagram</span>
                        </a>
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Perguntas rápidas */}
          <div className="px-3.5 py-2 border-t border-[#14202B]/10 bg-[#FBF9F4] flex items-center gap-1.5 overflow-x-auto">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className="shrink-0 px-2.5 py-1.5 bg-[#F4EFE6] border border-[#14202B]/12 text-[11px] text-[#14202B] rounded-sm hover:border-[#C2A15C] cursor-pointer whitespace-nowrap"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Campo de mensagem + Redes sociais diretas */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-[#14202B]/12 bg-white flex items-center gap-2"
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={`Pergunte à ${ASSISTANT_NAME}...`}
              aria-label={`Escreva sua dúvida para ${ASSISTANT_NAME}`}
              className="flex-1 h-10 px-3 bg-[#FBF9F4] border border-[#14202B]/15 text-xs text-[#14202B] rounded-sm focus:border-[#C2A15C] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Enviar pergunta"
              className="w-10 h-10 bg-[#0A1622] text-[#F4EFE6] rounded-sm inline-flex items-center justify-center hover:bg-[#10222F] cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      ) : (
        /* Botão flutuante esquerdo humanizado com foto e nome */
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Conversar com ${ASSISTANT_NAME}, assistente virtual`}
          className="group flex items-center gap-2.5 pl-1.5 pr-4 py-1.5 rounded-full bg-[#0A1622] text-[#F4EFE6] border border-[#C2A15C]/65 shadow-xl hover:bg-[#10222F] hover:border-[#C2A15C] transition-all duration-200 cursor-pointer"
        >
          <div className="relative shrink-0">
            <img
              src={ASSISTANT_AVATAR}
              alt={`${ASSISTANT_NAME}, assistente da Icaraí Imóveis`}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover object-top border border-[#C2A15C]"
            />
            <span
              aria-hidden="true"
              className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#25D366] ring-2 ring-[#0A1622]"
            />
          </div>
          <div className="text-left leading-tight">
            <p className="text-xs font-semibold text-[#F4EFE6]">{ASSISTANT_NAME}</p>
            <p className="text-[10px] text-[#C2A15C] whitespace-nowrap">Posso ajudar?</p>
          </div>
        </button>
      )}
    </div>
  );
}
