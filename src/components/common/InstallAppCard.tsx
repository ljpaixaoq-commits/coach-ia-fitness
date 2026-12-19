import React, { useEffect, useState } from 'react';
import { Download, Share, Smartphone, QrCode, X, Link2, Check } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const InstallAppCard: React.FC = () => {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [copied, setCopied] = useState(false);

  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as any).standalone === true;

  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isAndroid = /android/i.test(navigator.userAgent);

  useEffect(() => {
    if (isStandalone) setInstalled(true);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [isStandalone]);

  const handleInstall = async () => {
    if (!deferred) {
      setShowHelp(true);
      return;
    }
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === 'accepted') setInstalled(true);
    setDeferred(null);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      const input = document.createElement('input');
      input.value = window.location.origin;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (installed) {
    return (
      <div className="bg-dark-900 border border-emerald-500/20 rounded-2xl p-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-white">App instalado</p>
            <p className="text-[11px] text-slate-400">O Coach IA já está na sua tela inicial.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-900 border border-blue-500/20 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-white">Acesso rápido ao Coach IA</p>
            <p className="text-[11px] text-slate-400">Instale na tela inicial e abra como um app (sem digitar link).</p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={handleInstall}
          className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center space-x-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{deferred ? 'Instalar app' : 'Como instalar'}</span>
        </button>
        <button
          onClick={handleCopy}
          className="px-3 py-2 rounded-xl bg-dark-850 border border-slate-700 hover:text-white text-slate-300 text-xs font-bold flex items-center space-x-1.5"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link2 className="w-3.5 h-3.5" />}
          <span>{copied ? 'Link copiado!' : 'Copiar link'}</span>
        </button>
        <button
          onClick={() => setShowHelp((v) => !v)}
          className="px-3 py-2 rounded-xl bg-dark-850 border border-slate-700 hover:text-white text-slate-300 text-xs font-bold flex items-center space-x-1.5"
        >
          <QrCode className="w-3.5 h-3.5" />
          <span>Dicas</span>
        </button>
      </div>

      {showHelp && (
        <div className="rounded-xl bg-dark-950 border border-slate-800 p-3 space-y-2 text-[11px] text-slate-300">
          <div className="flex items-start justify-between">
            <p className="font-bold text-white text-xs">Como instalar</p>
            <button onClick={() => setShowHelp(false)} className="text-slate-500 hover:text-white"><X className="w-3.5 h-3.5" /></button>
          </div>
          {(isAndroid || (!isIos && !isAndroid)) && (
            <p><span className="text-blue-300 font-semibold">Android (Chrome):</span> toque no menu <span className="text-white">⋮</span> → <span className="text-white">"Instalar app"</span> ou <span className="text-white">"Adicionar à tela inicial"</span>.</p>
          )}
          {(isIos || (!isIos && !isAndroid)) && (
            <p className="flex items-start gap-1"><Share className="w-3.5 h-3.5 text-blue-300 mt-0.5 shrink-0" /><span><span className="text-blue-300 font-semibold">iPhone (Safari):</span> toque em <span className="text-white">Compartilhar</span> → <span className="text-white">"Adicionar à Tela de Início"</span>.</span></p>
          )}
          <p className="text-slate-400">Dica: envie o link pelo WhatsApp e fixe a conversa para acessar em 1 toque.</p>
        </div>
      )}
    </div>
  );
};
