import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useSiteData } from '../context/SiteContext';
import { LUXURY_EASE } from './MotionPrimitives';
import { submitLead } from '../lib/dataService';
import { buildWhatsAppUrl, maskBrazilianPhone } from '../lib/whatsapp';
import type { Lead } from '../types/domain';

interface LeadFormProps {
  interestType?: Lead['interestType'];
  propertyId?: string | null;
  propertyTitle?: string | null;
  defaultNeighborhood?: string;
  darkSurface?: boolean;
  showPropertyFields?: boolean;
  submitLabel?: string;
}

export function LeadForm({
  interestType = 'contato',
  propertyId = null,
  propertyTitle = null,
  defaultNeighborhood = '',
  darkSurface = false,
  showPropertyFields = false,
  submitLabel = 'Enviar mensagem',
}: LeadFormProps) {
  const { settings } = useSiteData();
  const location = useLocation();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [neighborhood, setNeighborhood] = useState(defaultNeighborhood);
  const [propertyType, setPropertyType] = useState('Apartamento');
  const [bedrooms, setBedrooms] = useState('3 quartos');
  const [message, setMessage] = useState(
    propertyTitle ? `Gostaria de confirmar disponibilidade e agendar visita: ${propertyTitle}.` : ''
  );
  const [lgpdConsent, setLgpdConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const inputClass = darkSurface
    ? 'w-full bg-[#10222F]/85 border border-[#F4EFE6]/18 text-[#F4EFE6] placeholder-[#F4EFE6]/40 px-4 py-3 text-sm rounded-xl focus:border-[#C2A15C] focus:outline-none transition-colors'
    : 'w-full bg-[#FBF9F4] border border-[#14202B]/18 text-[#14202B] placeholder-[#6B7A83] px-4 py-3 text-sm rounded-xl focus:border-[#C2A15C] focus:outline-none transition-colors';

  const labelClass = darkSurface
    ? 'block text-xs tracking-wider uppercase text-[#F4EFE6]/75 mb-1.5'
    : 'block text-xs tracking-wider uppercase text-[#6B7A83] mb-1.5';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Informe seu nome completo.');
      return;
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      setError('Informe um WhatsApp ou telefone válido com DDD.');
      return;
    }
    if (!message.trim() && !showPropertyFields) {
      setError('Escreva uma mensagem breve sobre o que você procura.');
      return;
    }
    if (!lgpdConsent) {
      setError('Confirme o consentimento para que a corretora entre em contato.');
      return;
    }

    setSubmitting(true);
    try {
      const compiledMessage = showPropertyFields
        ? `Captação de imóvel (${propertyType}, ${bedrooms}, bairro ${neighborhood || 'Niterói'}). ${message.trim()}`.trim()
        : message.trim();

      await submitLead({
        name,
        phone,
        email,
        interestType,
        propertyId,
        propertyTitle,
        neighborhood,
        propertyType: showPropertyFields ? propertyType : '',
        bedrooms: showPropertyFields ? bedrooms : '',
        message: compiledMessage || 'Solicitação de contato pelo site.',
        sourcePath: location.pathname,
        lgpdConsent: true,
      });
      setSubmitted(true);
    } catch {
      setError('Não foi possível registrar agora. Você pode falar direto no WhatsApp abaixo.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    const waText =
      interestType === 'venda'
        ? `Olá Luzanira, enviei os dados do meu imóvel (${propertyType} em ${neighborhood || 'Niterói'}) pelo site e gostaria de conversar.`
        : propertyTitle
        ? `Olá Luzanira, enviei solicitação no site sobre: ${propertyTitle}.`
        : `Olá Luzanira, acabei de enviar uma mensagem pelo site da Icaraí Imóveis.`;

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: LUXURY_EASE }}
        className={`p-6 sm:p-8 rounded-2xl border ${
          darkSurface
            ? 'bg-[#10222F] border-[#C2A15C]/40 text-[#F4EFE6]'
            : 'bg-[#FBF9F4] border-[#C2A15C]/50 text-[#14202B]'
        }`}
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#C2A15C] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-3">
            <h3 className="font-serif-editorial text-xl">Solicitação registrada</h3>
            <p className={`text-sm leading-relaxed ${darkSurface ? 'text-[#F4EFE6]/75' : 'text-[#6B7A83]'}`}>
              Luzanira Campos recebeu seu contato e retornará pelo WhatsApp informado. Se preferir atendimento imediato, inicie a conversa agora:
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={buildWhatsAppUrl(waText, settings.whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-6 py-2.5 btn-luxury-gold text-xs font-semibold uppercase tracking-wider"
              >
                Abrir WhatsApp agora
              </a>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="text-xs underline opacity-75 hover:opacity-100 cursor-pointer"
              >
                Enviar outra mensagem
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`lead-name-${interestType}`} className={labelClass}>
            Nome *
          </label>
          <input
            id={`lead-name-${interestType}`}
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Seu nome"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor={`lead-phone-${interestType}`} className={labelClass}>
            WhatsApp / Telefone *
          </label>
          <input
            id={`lead-phone-${interestType}`}
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(maskBrazilianPhone(e.target.value))}
            placeholder="(21) 99999-9999"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor={`lead-email-${interestType}`} className={labelClass}>
          E-mail (opcional)
        </label>
        <input
          id={`lead-email-${interestType}`}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="voce@exemplo.com"
          className={inputClass}
        />
      </div>

      {showPropertyFields && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="lead-neighborhood" className={labelClass}>
              Bairro
            </label>
            <input
              id="lead-neighborhood"
              type="text"
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              placeholder="Ex.: Icaraí"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="lead-prop-type" className={labelClass}>
              Tipo do imóvel
            </label>
            <select
              id="lead-prop-type"
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value)}
              className={inputClass}
            >
              <option value="Apartamento">Apartamento</option>
              <option value="Cobertura">Cobertura</option>
              <option value="Casa">Casa</option>
            </select>
          </div>
          <div>
            <label htmlFor="lead-bedrooms" className={labelClass}>
              Quartos
            </label>
            <select
              id="lead-bedrooms"
              value={bedrooms}
              onChange={(e) => setBedrooms(e.target.value)}
              className={inputClass}
            >
              <option value="1 quarto">1 quarto</option>
              <option value="2 quartos">2 quartos</option>
              <option value="3 quartos">3 quartos</option>
              <option value="4+ quartos">4+ quartos</option>
            </select>
          </div>
        </div>
      )}

      <div>
        <label htmlFor={`lead-msg-${interestType}`} className={labelClass}>
          {showPropertyFields ? 'Detalhes do imóvel (opcional)' : 'Mensagem *'}
        </label>
        <textarea
          id={`lead-msg-${interestType}`}
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={
            showPropertyFields
              ? 'Rua, edifício, andar ou observações que queira compartilhar...'
              : 'Conte o que procura em Niterói ou qual imóvel deseja visitar.'
          }
          className={inputClass}
        />
      </div>

      <label className="flex items-start gap-2.5 text-xs leading-relaxed cursor-pointer">
        <input
          type="checkbox"
          checked={lgpdConsent}
          onChange={(e) => setLgpdConsent(e.target.checked)}
          className="mt-0.5 accent-[#C2A15C] w-4 h-4 shrink-0"
        />
        <span className={darkSurface ? 'text-[#F4EFE6]/70' : 'text-[#6B7A83]'}>
          Concordo com o uso dos meus dados para retorno de atendimento imobiliário pela Icaraí Imóveis, conforme a{' '}
          <Link to="/privacidade" className="underline hover:text-[#C2A15C]">
            Política de Privacidade (LGPD)
          </Link>
          .
        </span>
      </label>

      {error && (
        <p role="alert" className="text-xs text-red-400 font-medium">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className={`w-full sm:w-auto min-h-[46px] px-8 py-3 text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer disabled:opacity-60 ${
          darkSurface ? 'btn-luxury-gold' : 'btn-luxury-navy'
        }`}
      >
        {submitting ? 'Enviando...' : submitLabel}
      </button>
    </form>
  );
}
