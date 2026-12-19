import React, { useEffect, useState } from 'react';
import { Share, PlusSquare, X, Smartphone } from 'lucide-react';

const DISMISS_KEY = 'coach_ios_install_dismissed_at';
const DISMISS_DAYS = 7;

function isIosSafari(): boolean {
  const ua = window.navigator.userAgent;
  const isIos = /iphone|ipad|ipod/i.test(ua);
  if (!isIos) return false;
  const isOther = /CriOS|FxiOS|OPiOS|EdgiOS|GSA/i.test(ua);
  if (isOther) return false;
  return /Safari/i.test(ua);
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as any).standalone === true
  );
}

export const IosInstallPrompt: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!isIosSafari() || isStandalone()) return;
    try {
      const dismissedAt = localStorage.getItem(DISMISS_KEY);
      if (dismissedAt) {
        const days = (Date.now() - Number(dismissedAt)) / (1000 * 60 * 60 * 24);
        if (days < DISMISS_DAYS) return;
      }
    } catch {
      // ignore
    }
    const t = window.setTimeout(() => setVisible(true), 1200);
    return () => window.clearTimeout(t);
  }, []);

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[200] p-3 sm:p-4 pointer-events-none">
      <div className="max-w-lg mx-auto pointer-events-auto rounded-2xl border border-blue-500/30 bg-[#141B2B]/95 backdrop-blur shadow-2xl shadow-black/40 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 to-blue-600 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Instale o Coach IA no seu iPhone</p>
              <p className="text-[11px] text-slate-400">Acesse como um app, sem digitar link.</p>
            </div>
          </div>
          <button onClick={dismiss} className="text-slate-400 hover:text-white p-1 -mr-1 -mt-1" aria-label="Fechar">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3 space-y-2 text-[12px] text-slate-200">
          <div className="flex items-center gap-2.5">
            <span className="w-5 h-5 rounded-full bg-blue-600/30 text-blue-300 text-[10px] font-bold flex items-center justify-center shrink-0">1</span>
            <span className="flex items-center gap-1.5">Toque em <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 text-white font-semibold"><Share className="w-3.5 h-3.5 text-blue-400" /> Compartilhar</span></span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="w-5 h-5 rounded-full bg-blue-600/30 text-blue-300 text-[10px] font-bold flex items-center justify-center shrink-0">2</span>
            <span>Toque em <span className="font-semibold text-white">Ver Mais</span></span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="w-5 h-5 rounded-full bg-blue-600/30 text-blue-300 text-[10px] font-bold flex items-center justify-center shrink-0">3</span>
            <span className="flex items-center gap-1.5">Toque em <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 text-white font-semibold"><PlusSquare className="w-3.5 h-3.5 text-blue-400" /> Adicionar à Tela de Início</span></span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="w-5 h-5 rounded-full bg-blue-600/30 text-blue-300 text-[10px] font-bold flex items-center justify-center shrink-0">4</span>
            <span>Toque em <span className="font-semibold text-white">Adicionar</span>. Pronto!</span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="text-[10px] text-slate-500">Leva poucos segundos.</p>
          <button onClick={dismiss} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold">
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
};
