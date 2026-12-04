import React, { useEffect } from 'react';
import { LeadForm } from '../components/LeadForm';
import { RevealSection } from '../components/MotionPrimitives';
import { useSiteData } from '../context/SiteContext';

export function SellPropertyPage() {
  const { settings } = useSiteData();

  useEffect(() => {
    document.title = 'Anunciar meu imóvel | Icaraí Imóveis';
  }, []);

  return (
    <div className="pt-24 sm:pt-32 pb-24 px-5 sm:px-8 max-w-[1160px] mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <RevealSection className="lg:col-span-5 space-y-5">
          <p className="editorial-kicker text-[#6B7A83]">Captação de imóveis · Niterói</p>
          <h1 className="font-serif-editorial text-[clamp(2.1rem,3.8vw,3.3rem)] leading-[1.1]">
            Quero vender meu imóvel
          </h1>
          <p className="text-base text-[#6B7A83] leading-relaxed">
            Informe o bairro, o tipo e o número de quartos. {settings.brokerName} entra em contato diretamente para conversar sobre apresentação, visita e publicação no {settings.instagramHandle}.
          </p>
          <p className="text-xs text-[#6B7A83] leading-relaxed">
            Não geramos avaliações automáticas genéricas: cada endereço é analisado pessoalmente.
          </p>
        </RevealSection>

        <RevealSection
          delay={0.1}
          className="lg:col-span-7 bg-[#FBF9F4] border border-[#14202B]/12 p-6 sm:p-10 rounded-2xl shadow-[0_18px_44px_-24px_rgba(10,22,34,0.18)]"
        >
          <LeadForm
            interestType="venda"
            showPropertyFields
            submitLabel="Enviar para a corretora"
          />
        </RevealSection>
      </div>
    </div>
  );
}
