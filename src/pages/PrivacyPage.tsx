import React, { useEffect } from 'react';
import { useSiteData } from '../context/SiteContext';

export function PrivacyPage() {
  const { settings } = useSiteData();

  useEffect(() => {
    document.title = 'Política de Privacidade (LGPD) | Icaraí Imóveis';
  }, []);

  return (
    <div className="pt-28 pb-24 px-5 sm:px-8 max-w-3xl mx-auto space-y-6">
      <p className="editorial-kicker text-[#6B7A83]">Privacidade e Proteção de Dados</p>
      <h1 className="font-serif-editorial text-3xl sm:text-4xl">Política de Privacidade (LGPD)</h1>
      <div className="space-y-4 text-sm sm:text-base text-[#14202B]/85 leading-relaxed">
        <p>
          A {settings.brandName} coleta nos formulários deste site apenas os dados estritamente necessários para responder à sua solicitação de atendimento imobiliário (nome, telefone/WhatsApp, e-mail opcional e informações sobre o imóvel de interesse).
        </p>
        <p>
          As informações enviadas não são vendidas nem compartilhadas com terceiros para fins publicitários. Elas são utilizadas exclusivamente por {settings.brokerName} para retorno de visitas, confirmação de disponibilidade e negociação.
        </p>
        <p>
          Para solicitar atualização ou exclusão dos seus dados de contato, entre em contato pelo WhatsApp oficial ou pelo e-mail {settings.email || 'informado na página de contato'}.
        </p>
      </div>
    </div>
  );
}
