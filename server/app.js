import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { ErroHttp, EMAIL_RE, texto, validar } from './validacao.js';
import { autenticar, exigirPerfil, conferirSenha, emitirToken, usuarioPublico } from './auth.js';
import { criarControle } from './control.js';

export function criarApp(store, { pastaWeb } = {}) {
  const app = express();
  const ctl = criarControle(store);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use((_req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' });
    next();
  });

  const api = express.Router();
  // O aplicativo Android (Capacitor) roda na origem http://localhost do próprio celular.
  // Só essas origens podem chamar a API de fora; nenhum outro site é liberado.
  const ORIGENS_APP = new Set(['http://localhost', 'https://localhost', 'capacitor://localhost']);
  api.use((req, res, next) => {
    const origem = req.headers.origin;
    if (origem && ORIGENS_APP.has(origem)) {
      res.set({
        'Access-Control-Allow-Origin': origem,
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
        'Access-Control-Max-Age': '600',
        Vary: 'Origin',
      });
      if (req.method === 'OPTIONS') return res.sendStatus(204);
    }
    next();
  });
  api.use((_req, res, next) => (res.set('Cache-Control', 'no-store'), next()));

  api.get('/saude', (_req, res) => res.json({ ok: true }));

  // UC10 — Fazer login (RF01)
  const tentativas = new Map();
  api.post('/auth/login', async (req, res) => {
    const email = texto(req.body?.email).toLowerCase();
    const senha = typeof req.body?.senha === 'string' ? req.body.senha : '';
    validar({
      email: !email ? 'Informe o e-mail.' : !EMAIL_RE.test(email) ? 'Digite um e-mail válido, como nome@exemplo.com.' : null,
      senha: !senha ? 'Informe a senha.' : null,
    });
    const chave = `${req.ip}|${email}`;
    const t = tentativas.get(chave) ?? { n: 0, ate: 0 };
    if (t.ate > Date.now()) throw new ErroHttp(429, 'Muitas tentativas. Aguarde um minuto e tente de novo.');
    const usuario = await store.findOne('usuarios', { email });
    if (!usuario || !(await conferirSenha(senha, usuario.senhaHash))) {
      t.n += 1;
      if (t.n >= 5) Object.assign(t, { n: 0, ate: Date.now() + 60_000 });
      tentativas.set(chave, t);
      throw new ErroHttp(401, 'E-mail ou senha incorretos. Confira os dados e tente de novo.');
    }
    if (usuario.ativo === false) throw new ErroHttp(403, 'Esta conta está desativada. Procure o administrador.');
    tentativas.delete(chave);
    res.json({ token: emitirToken(usuario), usuario: usuarioPublico(usuario) });
  });

  api.use(autenticar(store));
  api.get('/eu', (req, res) => res.json(req.usuario));

  // ---------- Paciente ----------
  const pac = express.Router();
  pac.use(exigirPerfil('paciente'));
  pac.get('/resumo', async (req, res) => res.json(await ctl.resumoPaciente(req.usuario)));
  pac.get('/orientacoes', async (req, res) => res.json(await ctl.listarOrientacoes(req.usuario.id)));
  pac.post('/orientacoes/:id/confirmar', async (req, res) => res.json(await ctl.confirmarOrientacao(req.usuario.id, req.params.id)));
  pac.get('/checklist', async (req, res) => res.json(await ctl.checklistPaciente(req.usuario.id)));
  pac.patch('/checklist/:id', async (req, res) => res.json(await ctl.marcarItem(req.usuario.id, req.params.id, req.body?.concluido)));
  pac.get('/sintomas', async (req, res) => {
    const lista = await ctl.sintomasDoPaciente(req.usuario.id);
    res.json(lista.map((s) => ({ ...s, avaliacaoNova: !!s.avaliacao && !s.avaliacaoVista })));
    for (const s of lista) if (s.avaliacao && !s.avaliacaoVista) await store.update('sintomas', s.id, { avaliacaoVista: true });
  });
  pac.post('/sintomas', async (req, res) => {
    const r = await ctl.registrarSintoma(req.usuario, req.body ?? {});
    res.status(r.duplicado ? 200 : 201).json(r);
  });
  pac.get('/lembretes', async (req, res) => res.json(await ctl.lembretes(req.usuario.id)));
  pac.post('/lembretes/:id/lido', async (req, res) => res.json(await ctl.marcarLembreteLido(req.usuario.id, req.params.id)));
  api.use('/paciente', pac);

  // ---------- Profissional ----------
  const pro = express.Router();
  pro.use(exigirPerfil('profissional'));
  pro.get('/painel', async (req, res) =>
    res.json(await ctl.painelProfissional({ busca: String(req.query.busca ?? ''), ordem: String(req.query.ordem ?? 'alertas') }))
  );
  pro.get('/pacientes', async (_req, res) => res.json(await ctl.listarUsuarios({ perfil: 'paciente' }).then((l) => l.filter((u) => u.ativo !== false))));
  pro.get('/pacientes/:id', async (req, res) => res.json(await ctl.detalhePaciente(req.params.id)));
  pro.post('/cirurgias', async (req, res) => res.status(201).json(await ctl.cadastrarCirurgia(req.usuario, req.body ?? {})));
  pro.get('/sintomas', async (req, res) => res.json(await ctl.listarSintomas({ status: req.query.status ? String(req.query.status) : undefined })));
  pro.get('/sintomas/:id', async (req, res) => res.json(await ctl.obterSintoma(req.params.id)));
  pro.post('/sintomas/:id/avaliacao', async (req, res) => res.json(await ctl.avaliarSintoma(req.usuario, req.params.id, req.body ?? {})));
  pro.get('/alertas', async (req, res) => res.json(await ctl.lembretes(req.usuario.id)));
  api.use('/profissional', pro);

  // ---------- Administrador ----------
  const adm = express.Router();
  adm.use(exigirPerfil('administrador'));
  adm.get('/usuarios', async (req, res) =>
    res.json(await ctl.listarUsuarios({ busca: String(req.query.busca ?? ''), perfil: String(req.query.perfil ?? '') }))
  );
  adm.get('/usuarios/:id', async (req, res) => {
    const u = await store.findOne('usuarios', { id: req.params.id });
    if (!u) throw new ErroHttp(404, 'Usuário não encontrado.');
    res.json(usuarioPublico(u));
  });
  adm.post('/usuarios', async (req, res) => res.status(201).json(await ctl.salvarUsuario(req.body ?? {})));
  adm.put('/usuarios/:id', async (req, res) => res.json(await ctl.salvarUsuario(req.body ?? {}, req.params.id)));
  adm.patch('/usuarios/:id/ativo', async (req, res) => res.json(await ctl.alterarAtivo(req.usuario.id, req.params.id, req.body?.ativo)));
  api.use('/admin', adm);

  api.use((_req, _res, next) => next(new ErroHttp(404, 'Recurso não encontrado.')));
  app.use('/api', api);

  // Interface web compilada (npm run build)
  if (pastaWeb && fs.existsSync(path.join(pastaWeb, 'index.html'))) {
    app.use(
      express.static(pastaWeb, {
        index: false,
        maxAge: '1h',
        setHeaders: (res, arquivo) => {
          // Arquivos com hash no nome nunca mudam; o service worker e o manifesto precisam estar sempre atualizados.
          if (arquivo.includes(`${path.sep}assets${path.sep}`)) res.set('Cache-Control', 'public, max-age=31536000, immutable');
          if (/(sw\.js|manifest\.webmanifest)$/.test(arquivo)) res.set('Cache-Control', 'no-cache');
          if (arquivo.endsWith('.webmanifest')) res.type('application/manifest+json');
        },
      })
    );
    app.get('/{*rota}', (_req, res) => res.sendFile(path.join(pastaWeb, 'index.html')));
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof ErroHttp) return res.status(err.status).json({ erro: err.message, campos: err.campos });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ erro: 'Requisição inválida.' });
    console.error(err);
    res.status(500).json({ erro: 'Não foi possível concluir agora. Tente novamente em instantes.' });
  });
  return app;
}
