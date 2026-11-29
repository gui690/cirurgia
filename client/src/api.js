const CHAVE = 'cc.sessao';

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
    resp = await fetch(`/api${caminho}`, {
      method: metodo,
      headers: {
        ...(corpo !== undefined && { 'Content-Type': 'application/json' }),
        ...(sessao?.token && { Authorization: `Bearer ${sessao.token}` }),
      },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new ErroApi(0, 'Sem conexão com o servidor. Verifique sua internet e tente de novo.');
  }
  const dados = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    if (resp.status === 401 && caminho !== '/auth/login') aoExpirar();
    throw new ErroApi(resp.status, dados.erro || 'Não foi possível concluir agora.', dados.campos);
  }
  return dados;
}
