import React, { useEffect, useState } from 'react';
import { AlertTriangle, CalendarClock, Phone, X } from 'lucide-react';
import { formatAccessDate, getAccessWarningMessage, todayDateOnly } from '../../lib/access';

interface AccessExpiryNoticeProps {
  userId: string;
  expiresAt?: string | null;
}

export const AccessExpiryNotice: React.FC<AccessExpiryNoticeProps> = ({ userId, expiresAt }) => {
  const message = getAccessWarningMessage(expiresAt);
  const today = todayDateOnly();
  const storageKey = `coach_access_warning_${userId}`;
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!message) {
      setIsOpen(false);
      return;
    }
    if (localStorage.getItem(storageKey) !== today) {
      setIsOpen(true);
    }
  }, [message, storageKey, today]);

  if (!message || !isOpen) return null;

  const dismiss = () => {
    localStorage.setItem(storageKey, today);
    setIsOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-2xl border border-amber-500/40 bg-dark-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Seu acesso está perto do fim</h2>
              <p className="text-[11px] text-slate-400 flex items-center space-x-1 mt-0.5">
                <CalendarClock className="w-3.5 h-3.5" />
                <span>Expira em {expiresAt ? formatAccessDate(expiresAt) : ''}</span>
              </p>
            </div>
          </div>
          <button
            onClick={dismiss}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-dark-800 transition-colors"
            aria-label="Fechar aviso"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-300">{message}</p>

        <div className="mt-4 rounded-xl border border-slate-700 bg-dark-850 p-3 text-xs text-slate-400 space-y-2">
          <p className="flex items-start space-x-2 leading-relaxed">
            <Phone className="w-3.5 h-3.5 mt-0.5 text-emerald-400 shrink-0" />
            <span>
              Caso queira continuar utilizando o sistema por favor entrar em contato com o administrador através do
              telefone: <strong className="text-emerald-300">(21)98898-1565</strong>
            </span>
          </p>
          <p>
            Para continuar usando o aplicativo depois do prazo, solicite a liberação ao administrador. Este aviso será
            exibido novamente amanhã.
          </p>
        </div>

        <button
          onClick={dismiss}
          className="mt-5 w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-dark-950 font-bold text-sm transition-all"
        >
          Entendi
        </button>
      </div>
    </div>
  );
};
