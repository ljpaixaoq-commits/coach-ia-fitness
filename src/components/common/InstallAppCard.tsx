import React, { useEffect, useState } from 'react';
import { Download, Share, Smartphone, QrCode, X, Link2, Check, MessageCircle } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface InstallAppCardProps {
  compact?: boolean;
}

export const InstallAppCard: React.FC<InstallAppCardProps> = ({ compact = false }) => {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [copied, setCopied] = useState(false);

  const configuredUrl = (import.meta.env.VITE_APP_URL as string | undefined)?.replace(/\/$/, '');
  const appUrl = configuredUrl || window.location.origin;
  const shareText = 'Acesse o Coach IA — seu treino, nutrição e saúde em um só lugar:';
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${appUrl}`)}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=0&data=${encodeURIComponent(appUrl)}`;

  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as any).standalone === true;

  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isAndroid = /android/i.test(navigator.userAgent);
  const canShare = typeof navigator.share === 'function';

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
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const input = document.createElement('input');
      input.value = appUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    if (canShare) {
      try {
        await navigator.share({ title: 'Coach IA Pessoal', text: shareText, url: appUrl });
        return;
      } catch {
        // usuário cancelou ou falhou: segue para fallback
      }
    }
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  if (installed) {
    return (
      <div className="bg-dark-900 border border-emerald-500/20 rounded-2xl p-4 space-y-3">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-white">App instalado</p>
            <p className="text-[11px] text-slate-400">O Coach IA já está na sua tela inicial.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleShare}
            className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center space-x-1.5"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Compartilhar no WhatsApp</span>
          </button>
          <button
            onClick={handleCopy}
            className="px-3 py-2 rounded-xl bg-dark-850 border border-slate-700 hover:text-white text-slate-300 text-xs font-bold flex items-center space-x-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link2 className="w-3.5 h-3.5" />}
            <span>{copied ? 'Link copiado!' : 'Copiar link'}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-dark-900 border border-blue-500/20 rounded-2xl ${compact ? 'p-3 space-y-2.5' : 'p-4 space-y-3'}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className={`bg-blue-500/10 rounded-lg text-blue-400 ${compact ? 'p-1.5' : 'p-2'}`}>
            <Smartphone className={compact ? 'w-4 h-4' : 'w-5 h-5'} />
          </div>
          <div>
            <p className={`${compact ? 'text-xs' : 'text-sm'} font-bold text-white`}>Acesso rápido ao Coach IA</p>
            <p className="text-[11px] text-slate-400">{compact ? 'Abra pelo link, WhatsApp ou QR Code — sem digitar.' : 'Instale na tela inicial ou compartilhe o link em 1 toque.'}</p>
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
          onClick={handleShare}
          className="px-3 py-2 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-bold flex items-center space-x-1.5"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>WhatsApp</span>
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
          <span>QR Code</span>
        </button>
      </div>

      {showHelp && (
        <div className="rounded-xl bg-dark-950 border border-slate-800 p-3 space-y-3 text-[11px] text-slate-300">
          <div className="flex items-start justify-between">
            <p className="font-bold text-white text-xs">Acesso fácil</p>
            <button onClick={() => setShowHelp(false)} className="text-slate-500 hover:text-white"><X className="w-3.5 h-3.5" /></button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-start">
            <div className="bg-white p-2 rounded-lg shrink-0">
              <img src={qrUrl} alt="QR Code para acessar o Coach IA" width={140} height={140} className="block" loading="lazy" />
            </div>
            <div className="space-y-2 min-w-0">
              <p className="text-slate-400">Escaneie o QR Code ou use o link abaixo:</p>
              <p className="text-blue-300 font-mono break-all bg-dark-900 border border-slate-800 rounded-lg px-2 py-1.5 select-all">{appUrl}</p>
              <p className="text-slate-400">Envie no WhatsApp e fixe a conversa para abrir em 1 toque.</p>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-2 space-y-1.5">
            <p className="font-semibold text-white">Como instalar na tela inicial</p>
            {(isAndroid || (!isIos && !isAndroid)) && (
              <p><span className="text-blue-300 font-semibold">Android (Chrome):</span> menu <span className="text-white">⋮</span> → <span className="text-white">"Instalar app"</span> / <span className="text-white">"Adicionar à tela inicial"</span>.</p>
            )}
            {(isIos || (!isIos && !isAndroid)) && (
              <p className="flex items-start gap-1"><Share className="w-3.5 h-3.5 text-blue-300 mt-0.5 shrink-0" /><span><span className="text-blue-300 font-semibold">iPhone (Safari):</span> <span className="text-white">Compartilhar</span> → <span className="text-white">Ver Mais</span> → <span className="text-white">"Adicionar à Tela de Início"</span> → <span className="text-white">Adicionar</span>.</span></p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
