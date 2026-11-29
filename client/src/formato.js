const DIA = 86_400_000;
const inicioDoDia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// "2026-12-05" -> Date local (sem deslocamento de fuso)
export const dataLocal = (iso) => {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d);
};

export function diasAte(dataIso) {
  return Math.round((dataLocal(dataIso) - inicioDoDia(new Date())) / DIA);
}

export const dataLonga = (iso) =>
  dataLocal(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

export const dataCurta = (iso) => dataLocal(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

export const hora = (d) => new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

// "Hoje · 09:00", "Amanhã · 20:00", "Em 7 dias", "Ontem · 18:00"
export function quando(isoDataHora) {
  const d = new Date(isoDataHora);
  const dif = Math.round((inicioDoDia(d) - inicioDoDia(new Date())) / DIA);
  if (dif === 0) return `Hoje, ${hora(d)}`;
  if (dif === 1) return `Amanhã, ${hora(d)}`;
  if (dif === -1) return `Ontem, ${hora(d)}`;
  if (dif > 1 && dif <= 6) return `${d.toLocaleDateString('pt-BR', { weekday: 'long' })}, ${hora(d)}`;
  if (dif > 6) return `Em ${dif} dias, ${d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}`;
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }) + `, ${hora(d)}`;
}

export function haQuanto(iso) {
  const min = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'ontem' : `há ${d} dias`;
}

export const iniciais = (nome = '') =>
  nome.replace(/^(Dra?\.)\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');

export const primeiroNome = (nome = '') => nome.replace(/^(Dra?\.)\s+/i, '').split(' ')[0];

export const NOME_PERFIL = { paciente: 'Paciente', profissional: 'Profissional', administrador: 'Administrador' };
export const NOME_INTENSIDADE = { leve: 'Leve', moderada: 'Moderada', intensa: 'Intensa' };
export const NOME_STATUS_CIRURGIA = { agendada: 'Agendada', confirmada: 'Confirmada', realizada: 'Realizada', cancelada: 'Cancelada' };
