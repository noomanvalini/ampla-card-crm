export const STATUS_OPTIONS = ['Aberto', 'Em Andamento', 'Aguardando', 'Concluído'];
export const URGENCY_OPTIONS = ['Baixa', 'Média', 'Alta', 'Crítica'];
export const BUSINESS_TYPE_OPTIONS = ['Empresa', 'Estabelecimento'];
export const ORIGIN_CHANNEL_OPTIONS = ['WhatsApp', 'E-mail', 'Telefone', 'Interno'];

export function formatTicketId(id) {
  if (id === undefined || id === null) return '#0000';
  return `#${String(id).padStart(4, '0')}`;
}

export function formatCNPJ(value) {
  if (!value) return '';
  const digits = String(value).replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  if (digits.length <= 12) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12, 14)}`;
}

export function formatDateBR(dateStr) {
  if (!dateStr) return '—';
  const clean = String(dateStr).split('T')[0];
  const parts = clean.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatDateTimeBR(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function getTodayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split('T')[0];
}

export function isOverdue(prazoFinal, status) {
  if (!prazoFinal || status === 'Concluído') return false;
  const today = getTodayISO();
  return String(prazoFinal).split('T')[0] < today;
}

export function isDueToday(prazoFinal, status) {
  if (!prazoFinal || status === 'Concluído') return false;
  const today = getTodayISO();
  return String(prazoFinal).split('T')[0] === today;
}

export function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function getUrgencyStyle(urgencia) {
  switch (urgencia) {
    case 'Crítica':
      return { bg: '#fef2f2', color: '#dc2626', border: '#fecaca', dot: '#dc2626' };
    case 'Alta':
      return { bg: '#fff7ed', color: '#ea580c', border: '#fed7aa', dot: '#ea580c' };
    case 'Média':
      return { bg: '#fefce8', color: '#ca8a04', border: '#fef08a', dot: '#eab308' };
    case 'Baixa':
    default:
      return { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0', dot: '#22c55e' };
  }
}

export function getStatusStyle(status) {
  switch (status) {
    case 'Concluído':
      return { bg: '#ecfdf5', color: '#059669', border: '#a7f3d0', accent: '#10b981' };
    case 'Em Andamento':
      return { bg: '#eff6ff', color: '#2563eb', border: '#bfdbfe', accent: '#3b82f6' };
    case 'Aguardando':
      return { bg: '#fefce8', color: '#b45309', border: '#fde68a', accent: '#f59e0b' };
    case 'Aberto':
    default:
      return { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1', accent: '#64748b' };
  }
}
