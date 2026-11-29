import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { ErroHttp } from './validacao.js';

// Em produção defina JWT_SECRET. Sem ela, gera-se um segredo por execução (sessões expiram ao reiniciar).
const SEGREDO = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const DURACAO = process.env.SESSAO_DURACAO || '8h';

export const PERFIS = ['paciente', 'profissional', 'administrador'];

export const gerarHash = (senha) => bcrypt.hash(senha, 10);
export const conferirSenha = (senha, hash) => bcrypt.compare(senha, hash);

export const emitirToken = (usuario) =>
  jwt.sign({ sub: usuario.id, perfil: usuario.perfil }, SEGREDO, { expiresIn: DURACAO });

export const usuarioPublico = ({ senhaHash, ...resto }) => resto;

export function autenticar(store) {
  return async (req, _res, next) => {
    const [tipo, token] = (req.headers.authorization || '').split(' ');
    if (tipo !== 'Bearer' || !token) throw new ErroHttp(401, 'Sua sessão terminou. Entre novamente.');
    let payload;
    try {
      payload = jwt.verify(token, SEGREDO);
    } catch {
      throw new ErroHttp(401, 'Sua sessão terminou. Entre novamente.');
    }
    const usuario = await store.findOne('usuarios', { id: payload.sub });
    if (!usuario || usuario.ativo === false) throw new ErroHttp(401, 'Conta indisponível. Procure o administrador.');
    req.usuario = usuarioPublico(usuario);
    next();
  };
}

// Controle de acesso por perfil (privacidade dos dados de saúde / LGPD).
export const exigirPerfil = (...perfis) => (req, _res, next) => {
  if (!perfis.includes(req.usuario.perfil)) throw new ErroHttp(403, 'Seu perfil não tem acesso a esta área.');
  next();
};
