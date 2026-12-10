export const DEFAULT_ACCESS_DAYS = 30;
export const ACCESS_WARNING_DAYS = 5;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function toDateOnly(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayDateOnly(): string {
  return toDateOnly(new Date());
}

export function addDaysToToday(days: number): string {
  const date = startOfToday();
  date.setDate(date.getDate() + days);
  return toDateOnly(date);
}

function parseDateOnly(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function getAccessDaysRemaining(expiresAt?: string | null): number | null {
  if (!expiresAt) return null;
  const expiration = parseDateOnly(expiresAt);
  if (!expiration) return null;
  return Math.round((expiration.getTime() - startOfToday().getTime()) / MS_PER_DAY);
}

export function isAccessExpired(expiresAt?: string | null): boolean {
  const remaining = getAccessDaysRemaining(expiresAt);
  return remaining !== null && remaining < 0;
}

export function isAccessEndingSoon(expiresAt?: string | null, threshold = ACCESS_WARNING_DAYS): boolean {
  const remaining = getAccessDaysRemaining(expiresAt);
  return remaining !== null && remaining >= 0 && remaining <= threshold;
}

export function formatAccessDate(expiresAt: string): string {
  const date = parseDateOnly(expiresAt);
  return date ? date.toLocaleDateString('pt-BR') : expiresAt;
}

export function getAccessWarningMessage(expiresAt?: string | null): string | null {
  const remaining = getAccessDaysRemaining(expiresAt);
  if (remaining === null || remaining < 0 || remaining > ACCESS_WARNING_DAYS) return null;

  const formattedDate = expiresAt ? formatAccessDate(expiresAt) : '';
  if (remaining === 0) {
    return `Seu acesso expira hoje (${formattedDate}). Após essa data, o acesso será bloqueado até que o administrador libere novamente.`;
  }
  if (remaining === 1) {
    return `Falta 1 dia para o seu acesso expirar (${formattedDate}). Depois disso, o acesso será bloqueado até a liberação do administrador.`;
  }
  return `Faltam ${remaining} dias para o seu acesso expirar (${formattedDate}). Depois disso, o acesso será bloqueado até a liberação do administrador.`;
}
