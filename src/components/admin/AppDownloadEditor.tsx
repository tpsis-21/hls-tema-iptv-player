import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { triggerToast } from './CmsToaster';
import { githubApi } from '../../lib/adminApi';
import { findProhibitedTerms } from '../../lib/content-guards';

type ProductConfig = {
  appName: string;
  playStoreId: string;
  guruUrl: string;
  downloaderCodeGeneral: string;
  downloaderCodeTvBox: string;
};

const DEFAULT_PRODUCT: ProductConfig = {
  appName: '',
  playStoreId: '',
  guruUrl: '',
  downloaderCodeGeneral: '',
  downloaderCodeTvBox: '',
};

export default function AppDownloadEditor() {
  const [product, setProduct] = useState<ProductConfig>(DEFAULT_PRODUCT);
  const [fullConfig, setFullConfig] = useState<Record<string, unknown>>({});
  const [fileSha, setFileSha] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    githubApi('read', 'src/data/siteConfig.json')
      .then((res) => {
        const parsed = JSON.parse(res?.content || '{}') as Record<string, unknown>;
        const p = (parsed.product && typeof parsed.product === 'object' ? parsed.product : {}) as ProductConfig;
        setFullConfig(parsed);
        setProduct({ ...DEFAULT_PRODUCT, ...p });
        setFileSha(res.sha);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const setField = (key: keyof ProductConfig, value: string) => {
    setProduct((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    const textBlob = JSON.stringify(product);
    const hits = findProhibitedTerms(textBlob);
    if (hits.length) {
      const msg = `Conteúdo contém termos não permitidos: ${hits.join(', ')}`;
      setError(msg);
      triggerToast(msg, 'error');
      return;
    }

    setSaving(true);
    setError('');
    triggerToast('Salvando app e download...', 'progress', 30);
    try {
      const payload = { ...fullConfig, product };
      const res = await githubApi('write', 'src/data/siteConfig.json', {
        content: JSON.stringify(payload, null, 2),
        sha: fileSha,
        message: 'CMS: atualizar app e download',
      });
      setFileSha(res.sha);
      setFullConfig(payload);
      triggerToast('Configurações salvas!', 'success', 100);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar';
      setError(msg);
      triggerToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-20 text-adm-ink-muted">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  const inputClass =
    'w-full bg-adm-surface border border-adm-border rounded-md px-3 py-2 text-sm text-adm-ink';

  return (
    <div className="max-w-2xl pb-24">
      <div className="flex items-center justify-between mb-6 p-4 bg-adm-surface border border-adm-border rounded-lg">
        <div>
          <h2 className="text-lg font-bold text-adm-ink">Aplicativo</h2>
          <p className="text-xs text-adm-ink-muted mt-1">Campos usados na página <code className="bg-adm-elev px-1 rounded">/download</code></p>
        </div>
        <button type="button" onClick={handleSave} disabled={saving} className="bg-adm-primary text-white px-5 py-2 rounded-lg text-sm font-bold disabled:opacity-50">
          {saving ? 'Salvando...' : 'Salvar'}
        </button>
      </div>

      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      <div className="p-6 bg-adm-surface border border-adm-border rounded-lg space-y-4">
        <div>
          <label className="text-xs font-bold text-adm-ink-muted uppercase">Nome do app</label>
          <input className={inputClass} value={product.appName} onChange={(e) => setField('appName', e.target.value)} />
        </div>
        <div>
          <label className="text-xs font-bold text-adm-ink-muted uppercase">ID Play Store</label>
          <input className={inputClass} value={product.playStoreId} onChange={(e) => setField('playStoreId', e.target.value)} placeholder="com.exemplo.player" />
        </div>
        <div>
          <label className="text-xs font-bold text-adm-ink-muted uppercase">URL Guru / APK</label>
          <input className={inputClass} value={product.guruUrl} onChange={(e) => setField('guruUrl', e.target.value)} placeholder="https://..." />
        </div>
        <div>
          <label className="text-xs font-bold text-adm-ink-muted uppercase">Código Downloader (geral)</label>
          <input className={inputClass} value={product.downloaderCodeGeneral} onChange={(e) => setField('downloaderCodeGeneral', e.target.value)} />
        </div>
        <div>
          <label className="text-xs font-bold text-adm-ink-muted uppercase">Código Downloader (TV Box)</label>
          <input className={inputClass} value={product.downloaderCodeTvBox} onChange={(e) => setField('downloaderCodeTvBox', e.target.value)} />
        </div>
      </div>
    </div>
  );
}
