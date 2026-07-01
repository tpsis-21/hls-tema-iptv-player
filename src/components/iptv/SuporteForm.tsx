import React, { useCallback, useMemo, useState } from 'react';

type Props = {
  whatsappUrl?: string;
  chatUrl?: string;
  mailtoEmail: string;
  channelsUnlocked?: boolean;
  showPriorityChannelCopy?: boolean;
};

function normalizeWhatsappUrl(raw: string) {
  const v = String(raw || '').trim();
  if (!v) return '';
  if (v.startsWith('http://') || v.startsWith('https://')) return v;
  if (v.startsWith('wa.me/')) return `https://${v}`;
  const digits = v.replace(/\D/g, '');
  if (!digits) return '';
  return `https://wa.me/${digits}`;
}

function isValidEmail(s: string) {
  const t = s.trim();
  if (t.length > 160) return false;
  return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(t);
}

export default function SuporteForm({
  whatsappUrl = '',
  chatUrl = '',
  mailtoEmail,
  channelsUnlocked = true,
  showPriorityChannelCopy = false,
}: Props) {
  const [nome, setNome] = useState('');
  const [emailCompra, setEmailCompra] = useState('');
  const [usuario, setUsuario] = useState('');
  const [dispositivo, setDispositivo] = useState('');
  const [motivo, setMotivo] = useState('');
  const [tentativas, setTentativas] = useState('');
  const [formError, setFormError] = useState('');
  const [codigoAcesso, setCodigoAcesso] = useState('');

  const mensagem = useMemo(
    () =>
      [
        'Olá, preciso de suporte.',
        '',
        `Nome: ${nome.trim()}`,
        `E-mail da compra: ${emailCompra.trim()}`,
        `Usuário: ${usuario.trim() || '-'}`,
        `Dispositivo: ${dispositivo.trim() || '-'}`,
        `Motivo da solicitação: ${motivo.trim()}`,
        `O que já tentei (opcional): ${tentativas.trim() || '-'}`,
      ].join('\n'),
    [nome, emailCompra, usuario, dispositivo, motivo, tentativas],
  );

  const assunto = useMemo(() => {
    if (!motivo.trim()) return 'Solicitação de suporte';
    return `Suporte - ${motivo.trim().slice(0, 60)}`;
  }, [motivo]);

  const emailHref = useMemo(
    () => `mailto:${mailtoEmail}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(mensagem)}`,
    [mailtoEmail, assunto, mensagem],
  );

  const whatsappHref = useMemo(() => {
    const base = normalizeWhatsappUrl(whatsappUrl);
    if (!base) return '';
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}text=${encodeURIComponent(mensagem)}`;
  }, [whatsappUrl, mensagem]);

  const validateAll = useCallback((): boolean => {
    if (!nome.trim()) {
      setFormError('Preencha o nome completo.');
      return false;
    }
    if (!isValidEmail(emailCompra)) {
      setFormError('Preencha um e-mail da compra válido.');
      return false;
    }
    if (!motivo.trim()) {
      setFormError('Descreva o motivo da solicitação de suporte.');
      return false;
    }
    setFormError('');
    return true;
  }, [nome, emailCompra, motivo]);

  const aplicarCodigoAcesso = useCallback(() => {
    const raw = codigoAcesso.trim();
    if (!raw) return;
    let t = raw;
    const fromQuery = raw.match(/[?&]t=([^&#\s]+)/);
    if (fromQuery?.[1]) {
      try {
        t = decodeURIComponent(fromQuery[1]);
      } catch {
        t = fromQuery[1];
      }
    }
    const path = window.location.pathname || '/suporte';
    window.location.assign(`${path}?t=${encodeURIComponent(t)}`);
  }, [codigoAcesso]);

  const openWhatsapp = () => {
    if (!validateAll() || !whatsappHref) return;
    window.open(whatsappHref, '_blank', 'noopener,noreferrer');
  };

  const openChat = () => {
    if (!validateAll() || !chatUrl) return;
    window.open(chatUrl, '_blank', 'noopener,noreferrer');
  };

  const openMailto = () => {
    if (!validateAll()) return;
    window.location.href = emailHref;
  };

  return (
    <div className="space-y-6">
      {formError && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-900" role="alert">
          {formError}
        </div>
      )}

      {!channelsUnlocked && (
        <div className="rounded-lg border border-primary/30 bg-soft p-4 space-y-3">
          <label htmlFor="suporte-codigo-t" className="block text-sm font-semibold text-ink">
            Código de acesso
          </label>
          <p className="text-xs text-ink-muted">
            Cole o código do e-mail (trecho após <span className="font-mono">?t=</span>) ou a URL inteira.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="suporte-codigo-t"
              value={codigoAcesso}
              onChange={(e) => setCodigoAcesso(e.target.value)}
              placeholder="Código ou link completo do e-mail"
              autoComplete="off"
              className="flex-1 border border-border rounded-lg px-3 py-2 font-mono text-sm bg-bg"
            />
            <button type="button" className="btn-accent shrink-0" onClick={aplicarCodigoAcesso}>
              Aplicar código
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="suporte-nome" className="block text-sm font-medium text-ink mb-1">
            Nome <span className="text-red-500">*</span>
          </label>
          <input id="suporte-nome" required className="w-full border border-border rounded-lg px-3 py-2 bg-bg" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Seu nome completo" />
        </div>
        <div>
          <label htmlFor="suporte-email" className="block text-sm font-medium text-ink mb-1">
            E-mail da compra <span className="text-red-500">*</span>
          </label>
          <input id="suporte-email" type="email" required className="w-full border border-border rounded-lg px-3 py-2 bg-bg" value={emailCompra} onChange={(e) => setEmailCompra(e.target.value)} placeholder="email@exemplo.com" />
        </div>
        <div>
          <label htmlFor="suporte-usuario" className="block text-sm font-medium text-ink mb-1">Usuário</label>
          <input id="suporte-usuario" className="w-full border border-border rounded-lg px-3 py-2 bg-bg" value={usuario} onChange={(e) => setUsuario(e.target.value)} placeholder="Opcional" />
        </div>
        <div>
          <label htmlFor="suporte-dispositivo" className="block text-sm font-medium text-ink mb-1">Dispositivo</label>
          <input id="suporte-dispositivo" className="w-full border border-border rounded-lg px-3 py-2 bg-bg" value={dispositivo} onChange={(e) => setDispositivo(e.target.value)} placeholder="Ex: Smart TV, Fire Stick" />
        </div>
      </div>

      <div>
        <label htmlFor="suporte-motivo" className="block text-sm font-medium text-ink mb-1">
          Motivo <span className="text-red-500">*</span>
        </label>
        <textarea id="suporte-motivo" required rows={3} className="w-full border border-border rounded-lg px-3 py-2 bg-bg" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex: não consigo logar, dúvida sobre renovação" />
      </div>

      <div>
        <label htmlFor="suporte-tentativas" className="block text-sm font-medium text-ink mb-1">O que já tentou (opcional)</label>
        <textarea id="suporte-tentativas" rows={2} className="w-full border border-border rounded-lg px-3 py-2 bg-bg" value={tentativas} onChange={(e) => setTentativas(e.target.value)} />
      </div>

      <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3">
        {channelsUnlocked ? (
          <>
            {whatsappHref ? (
              <button type="button" className="btn-accent" onClick={openWhatsapp}>Enviar via WhatsApp</button>
            ) : null}
            {chatUrl ? (
              <button type="button" className="btn-outline" onClick={openChat}>Abrir chat</button>
            ) : null}
            <button type="button" className="btn-outline" onClick={openMailto}>
              {showPriorityChannelCopy ? 'Canal prioritário (cliente)' : 'Enviar por e-mail'}
            </button>
          </>
        ) : (
          <>
            <p className="text-sm text-ink-muted text-center w-full">
              Use o código acima para liberar WhatsApp e e-mail prioritário. Enquanto isso:
            </p>
            <button type="button" className="btn-outline" onClick={openMailto}>Enviar mensagem (contato)</button>
          </>
        )}
      </div>
    </div>
  );
}
