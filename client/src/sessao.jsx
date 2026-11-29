import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, lerSessao, gravarSessao, definirAoExpirar } from './api.js';

const SessaoCtx = createContext(null);
export const useSessao = () => useContext(SessaoCtx);

export const INICIO_POR_PERFIL = { paciente: '/paciente', profissional: '/profissional', administrador: '/admin/usuarios' };

export function SessaoProvider({ children }) {
  const [sessao, setSessao] = useState(lerSessao);
  const [expirou, setExpirou] = useState(false);

  const sair = useCallback((porExpiracao = false) => {
    gravarSessao(null);
    setSessao(null);
    setExpirou(porExpiracao);
  }, []);

  useEffect(() => { definirAoExpirar(() => sair(true)); }, [sair]);

  const entrar = useCallback(async (email, senha) => {
    const r = await api('/auth/login', { metodo: 'POST', corpo: { email, senha } });
    gravarSessao(r);
    setSessao(r);
    setExpirou(false);
    return r.usuario;
  }, []);

  return (
    <SessaoCtx.Provider value={{ usuario: sessao?.usuario ?? null, entrar, sair, expirou }}>
      {children}
    </SessaoCtx.Provider>
  );
}
