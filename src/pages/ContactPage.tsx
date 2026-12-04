import React, { useEffect } from 'react';
import { LeadForm } from '../components/LeadForm';
import { RevealSection } from '../components/MotionPrimitives';
import { useSiteData } from '../context/SiteContext';
import { buildWhatsAppUrl, formatWhatsAppDisplay } from '../lib/whatsapp';

export function ContactPage() {
  const { settings } = useSiteData();

  useEffect(() => {
    document.title = 'Contato | Icaraí Imóveis — Niterói';
  }, []);

  const whatsappHref = buildWhatsAppUrl(
    'Olá Luzanira, entrei em contato pela página de atendimento do site da Icaraí Imóveis.',
    settings.whatsappNumber
  );

  return (
    <div className="pt-24 sm:pt-32 pb-24 px-5 sm:px-8 max-w-[1360px] mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <RevealSection className="lg:col-span-5 space-y-6">
          <p className="editorial-kicker text-[#6B7A83]">Atendimento · Niterói, RJ</p>
          <h1 className="font-serif-editorial text-[clamp(2.2rem,4vw,3.5rem)] leading-[1.1]">
            Fale com a Icaraí Imóveis
          </h1>
          <p className="text-base text-[#6B7A83] leading-relaxed">
            Atendimento direto com {settings.brokerName} para agendar visitas, confirmar disponibilidade de imóveis ou tirar dúvidas sobre endereços em Niterói.
          </p>

          <div className="pt-4 border-t border-[#14202B]/12 space-y-5">
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B7A83] mb-1">
                WhatsApp oficial
              </p>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="font-serif-editorial text-2xl text-[#14202B] hover:text-[#C2A15C] transition-colors tabular-nums"
              >
                {formatWhatsAppDisplay(settings.whatsappNumber)}
              </a>
            </div>

            {settings.email && (
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B7A83] mb-1">
                  E-mail
                </p>
                <a
                  href={`mailto:${settings.email}`}
                  className="text-base text-[#14202B] hover:text-[#C2A15C]"
                >
                  {settings.email}
                </a>
              </div>
            )}

            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B7A83] mb-1">
                Instagram oficial
              </p>
              <a
                href="https://www.instagram.com/icarai.imoveis/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-base text-[#14202B] hover:text-[#C2A15C]"
              >
                {settings.instagramHandle}
              </a>
            </div>

            {settings.officeAddress && (
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B7A83] mb-1">
                  Endereço
                </p>
                <p className="text-sm text-[#14202B]/85">{settings.officeAddress}</p>
              </div>
            )}

            {settings.businessHours && (
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B7A83] mb-1">
                  Horário de atendimento
                </p>
                <p className="text-sm text-[#14202B]/85">{settings.businessHours}</p>
              </div>
            )}
          </div>
        </RevealSection>

        <RevealSection
          delay={0.1}
          className="lg:col-span-7 bg-[#FBF9F4] border border-[#14202B]/12 p-6 sm:p-10 rounded-2xl shadow-[0_18px_44px_-24px_rgba(10,22,34,0.18)]"
        >
          <p className="editorial-kicker text-[#6B7A83] mb-2">Formulário de contato</p>
          <h2 className="font-serif-editorial text-2xl mb-6">Envie sua mensagem</h2>
          <LeadForm interestType="contato" />
        </RevealSection>
      </div>
    </div>
  );
}
