import { Capacitor } from '@capacitor/core';

const CHAVE = 'cc.sessao';
const CHAVE_SERVIDOR = 'elo.servidor';

// true quando o Elo roda como aplicativo instalado no Android (e não no navegador).
export const ehApp = Capacitor.isNativePlatform();

// No navegador a API está no mesmo endereço da página. No aplicativo, no endereço configurado.
export function lerServidor() {
  try {
    return localStorage.getItem(CHAVE_SERVIDOR) || '';
  } catch {
    return '';
  }
}

export function normalizarServidor(texto) {
  let t = texto.trim().replace(/\/+$/, '');
  if (!t) return '';
  if (!/^https?:\/\//i.test(t)) t = `http://${t}`;
  if (/^http:\/\/[^/:]+$/i.test(t)) t += ':3001'; // sem porta: usa a porta padrão do Elo
  return t;
}

export function gravarServidor(endereco) {
  try {
    localStorage.setItem(CHAVE_SERVIDOR, endereco);
  } catch { /* ignora */ }
}

const baseApi = () => (ehApp ? lerServidor() : '') + '/api';

// Confere se há um servidor do Elo respondendo no endereço informado.
export async function testarServidor(endereco) {
  const controle = new AbortController();
  const tempo = setTimeout(() => controle.abort(), 6000);
  try {
    const r = await fetch(`${endereco}/api/saude`, { signal: controle.signal });
    const dados = await r.json();
    return r.ok && dados.ok === true;
  } catch {
    return false;
  } finally {
    clearTimeout(tempo);
  }
}

export function lerSessao() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE)) ?? null;
  } catch {
    return null;
  }
}
export function gravarSessao(sessao) {
  try {
    if (sessao) localStorage.setItem(CHAVE, JSON.stringify(sessao));
    else localStorage.removeItem(CHAVE);
  } catch { /* armazenamento indisponível: sessão fica só na memória */ }
}

export class ErroApi extends Error {
  constructor(status, mensagem, campos) {
    super(mensagem);
    this.status = status;
    this.campos = campos ?? {};
  }
}

let aoExpirar = () => {};
export const definirAoExpirar = (fn) => (aoExpirar = fn);

export async function api(caminho, { metodo = 'GET', corpo } = {}) {
  const sessao = lerSessao();
  let resp;
  try {
    resp = await fetch(`${baseApi()}${caminho}`, {
      method: metodo,
      headers: {
        ...(corpo !== undefined && { 'Content-Type': 'application/json' }),
        ...(sessao?.token && { Authorization: `Bearer ${sessao.token}` }),
      },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new ErroApi(0, ehApp ? 'Não foi possível falar com o servidor do Elo. Confira se ele está ligado e se o celular está no mesmo Wi-Fi.' : 'Sem conexão com o servidor. Verifique sua internet e tente de novo.');
  }
  const dados = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    if (resp.status === 401 && caminho !== '/auth/login') aoExpirar();
    throw new ErroApi(resp.status, dados.erro || 'Não foi possível concluir agora.', dados.campos);
  }
  return dados;
}
