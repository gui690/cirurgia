import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { FileStore, MongoStore } from '../server/store.js';
import { criarApp } from '../server/app.js';
import { semear, SENHA_DEMO } from '../server/seed.js';

let servidor, base, store;

// Por padrão usa armazenamento em memória. Com MONGODB_URI_TESTE, roda contra um MongoDB real.
before(async () => {
  store = process.env.MONGODB_URI_TESTE
    ? await MongoStore.conectar(process.env.MONGODB_URI_TESTE, 'cirurgia_conectada_teste')
    : new FileStore(null);
  await semear(store);
  servidor = criarApp(store).listen(0);
  base = `http://127.0.0.1:${servidor.address().port}/api`;
});
after(async () => {
  servidor.close();
  await store.fechar();
});

async function req(caminho, { token, metodo = 'GET', corpo } = {}) {
  const r = await fetch(base + caminho, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: corpo && JSON.stringify(corpo),
  });
  return { status: r.status, corpo: await r.json() };
}
const entrar = async (email) => (await req('/auth/login', { metodo: 'POST', corpo: { email, senha: SENHA_DEMO } })).corpo.token;

test('UC10 login: valida campos, rejeita senha errada e aceita credenciais corretas', async () => {
  let r = await req('/auth/login', { metodo: 'POST', corpo: { email: 'invalido', senha: '' } });
  assert.equal(r.status, 422);
  assert.ok(r.corpo.campos.email && r.corpo.campos.senha);
  r = await req('/auth/login', { metodo: 'POST', corpo: { email: 'maria@email.com', senha: 'errada' } });
  assert.equal(r.status, 401);
  r = await req('/auth/login', { metodo: 'POST', corpo: { email: 'MARIA@email.com', senha: SENHA_DEMO } });
  assert.equal(r.status, 200);
  assert.equal(r.corpo.usuario.perfil, 'paciente');
  assert.equal(r.corpo.usuario.senhaHash, undefined);
});

test('controle de acesso por perfil', async () => {
  const pac = await entrar('maria@email.com');
  assert.equal((await req('/profissional/painel', { token: pac })).status, 403);
  assert.equal((await req('/admin/usuarios', { token: pac })).status, 403);
  assert.equal((await req('/paciente/resumo')).status, 401);
});

test('UC20/UC21 confirmar orientações atualiza o checklist (UC30)', async () => {
  const tk = await entrar('maria@email.com');
  const { corpo } = await req('/paciente/orientacoes', { token: tk });
  for (const o of corpo.orientacoes.filter((x) => x.status === 'pendente')) {
    const r = await req(`/paciente/orientacoes/${o.id}/confirmar`, { token: tk, metodo: 'POST' });
    assert.equal(r.corpo.status, 'confirmada');
  }
  const ck = (await req('/paciente/checklist', { token: tk })).corpo;
  const auto = ck.itens.find((i) => i.automatico);
  assert.equal(auto.concluido, true);
  // item automático não pode ser marcado manualmente
  assert.equal((await req(`/paciente/checklist/${auto.id}`, { token: tk, metodo: 'PATCH', corpo: { concluido: false } })).status, 409);
  const manual = ck.itens.find((i) => !i.automatico && !i.concluido);
  const r = await req(`/paciente/checklist/${manual.id}`, { token: tk, metodo: 'PATCH', corpo: { concluido: true } });
  assert.equal(r.corpo.concluidos, ck.concluidos + 1);
});

test('diagrama de sequência: paciente registra sintoma, profissional avalia, paciente vê a avaliação', async () => {
  const pac = await entrar('maria@email.com');
  const pro = await entrar('helena@cirurgiaconectada.com');

  assert.equal((await req('/paciente/sintomas', { token: pac, metodo: 'POST', corpo: { descricao: '', intensidade: 'x' } })).status, 422);
  const r1 = await req('/paciente/sintomas', { token: pac, metodo: 'POST', corpo: { descricao: 'Febre baixa à noite', intensidade: 'intensa' } });
  assert.equal(r1.status, 201);
  // envio duplicado não cria outro registro
  const r2 = await req('/paciente/sintomas', { token: pac, metodo: 'POST', corpo: { descricao: 'Febre baixa à noite', intensidade: 'intensa' } });
  assert.equal(r2.corpo.duplicado, true);

  const novos = (await req('/profissional/sintomas?status=novo', { token: pro })).corpo;
  assert.equal(novos[0].intensidade, 'intensa'); // intensos primeiro
  assert.ok(novos.some((s) => s.id === r1.corpo.sintoma.id));
  const alertas = (await req('/profissional/alertas', { token: pro })).corpo;
  assert.ok(alertas.some((a) => a.tipo === 'alerta' && a.titulo.includes('Maria')));

  assert.equal((await req(`/profissional/sintomas/${r1.corpo.sintoma.id}/avaliacao`, { token: pro, metodo: 'POST', corpo: { texto: ' ' } })).status, 422);
  const av = await req(`/profissional/sintomas/${r1.corpo.sintoma.id}/avaliacao`, { token: pro, metodo: 'POST', corpo: { texto: 'Tome antitérmico e meça a temperatura.' } });
  assert.equal(av.corpo.status, 'avaliado');

  const meus = (await req('/paciente/sintomas', { token: pac })).corpo;
  assert.equal(meus.find((s) => s.id === r1.corpo.sintoma.id).avaliacao.texto, 'Tome antitérmico e meça a temperatura.');
  const lembretes = (await req('/paciente/lembretes', { token: pac })).corpo;
  assert.ok(lembretes.some((l) => l.tipo === 'avaliacao'));
});

test('UC60/UC61 cadastrar cirurgia cria orientações, checklist e lembretes', async () => {
  const pro = await entrar('helena@cirurgiaconectada.com');
  const adm = await entrar('admin@cirurgiaconectada.com');
  const carlos = (await req('/admin/usuarios?busca=carlos', { token: adm })).corpo[0];

  const inv = await req('/profissional/cirurgias', { token: pro, metodo: 'POST', corpo: { pacienteId: '', data: '2026-13-01', horario: '25:00' } });
  assert.equal(inv.status, 422);
  assert.deepEqual(Object.keys(inv.corpo.campos).sort(), ['data', 'horario', 'pacienteId']);

  const r = await req('/profissional/cirurgias', {
    token: pro,
    metodo: 'POST',
    corpo: { pacienteId: carlos.id, data: '2030-01-15', horario: '08:00', orientacoes: [{ titulo: 'Jejum', descricao: '8 horas' }] },
  });
  assert.equal(r.status, 201);
  const tk = await entrar('carlos@email.com');
  const resumo = (await req('/paciente/resumo', { token: tk })).corpo;
  assert.equal(resumo.cirurgia.id, r.corpo.id);
  assert.equal(resumo.checklist.total, 5);
  assert.equal(resumo.orientacoesPendentes, 1);
  assert.ok((await req('/paciente/lembretes', { token: tk })).corpo.length >= 3);
});

test('UC50 gerenciar usuários: criar, validar e desativar', async () => {
  const adm = await entrar('admin@cirurgiaconectada.com');
  const dup = await req('/admin/usuarios', { token: adm, metodo: 'POST', corpo: { nome: 'X', email: 'maria@email.com', perfil: 'paciente', senha: '12345678' } });
  assert.equal(dup.status, 422);
  assert.ok(dup.corpo.campos.email);
  const novo = await req('/admin/usuarios', { token: adm, metodo: 'POST', corpo: { nome: 'Paula Reis', email: 'paula@email.com', perfil: 'paciente', senha: 'senhaforte1' } });
  assert.equal(novo.status, 201);
  const tk = (await req('/auth/login', { metodo: 'POST', corpo: { email: 'paula@email.com', senha: 'senhaforte1' } })).corpo.token;
  assert.ok(tk);
  await req(`/admin/usuarios/${novo.corpo.id}/ativo`, { token: adm, metodo: 'PATCH', corpo: { ativo: false } });
  assert.equal((await req('/paciente/resumo', { token: tk })).status, 401);
  assert.equal((await req('/auth/login', { metodo: 'POST', corpo: { email: 'paula@email.com', senha: 'senhaforte1' } })).status, 403);
});
