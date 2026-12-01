// Dados de demonstração. Executado automaticamente quando o banco está vazio,
// ou manualmente com `npm run seed` (recria tudo).
import { pathToFileURL } from 'node:url';
import { gerarHash } from './auth.js';
import { criarControle } from './control.js';
import { notificar } from './notificacoes.js';

export const SENHA_DEMO = 'cirurgia123';

const dia = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const horasAtras = (h) => new Date(Date.now() - h * 3600_000).toISOString();

const ORIENTACOES = [
  { titulo: 'Jejum antes da cirurgia', descricao: 'Não coma nem beba nada, nem água, nas 8 horas anteriores ao horário marcado. Se tomar remédio de uso contínuo, use só um pequeno gole de água.' },
  { titulo: 'Exames e documentos', descricao: 'Leve documento com foto, carteirinha do convênio e todos os exames pedidos pela equipe, inclusive os de imagem.' },
  { titulo: 'Medicamentos', descricao: 'Confirme com a equipe quais remédios devem ser suspensos. Anticoagulantes e anti-inflamatórios costumam ser interrompidos dias antes.' },
  { titulo: 'Higiene no dia', descricao: 'Tome banho na manhã da cirurgia. Não use cremes, maquiagem, esmalte, joias ou piercings.' },
  { titulo: 'Acompanhante', descricao: 'Venha com um adulto que possa ficar com você durante a alta. Você não poderá dirigir depois do procedimento.' },
];

export async function semear(store) {
  await store.limpar();
  const ctl = criarControle(store);
  const senhaHash = await gerarHash(SENHA_DEMO);
  const criar = (nome, email, perfil, extra = {}) =>
    store.insert('usuarios', { nome, email, perfil, telefone: '', ativo: true, criadoEm: new Date().toISOString(), senhaHash, ...extra });

  await criar('Rafael Mendes', 'admin@cirurgiaconectada.com', 'administrador');
  const dra = await criar('Dra. Helena Costa', 'helena@cirurgiaconectada.com', 'profissional');
  await criar('Dr. Tiago Moura', 'tiago@cirurgiaconectada.com', 'profissional');
  const maria = await criar('Maria Oliveira', 'maria@email.com', 'paciente', { telefone: '(11) 98765-4321' });
  const joao = await criar('João Pereira', 'joao@email.com', 'paciente');
  const ana = await criar('Ana Lúcia Santos', 'ana@email.com', 'paciente');
  await criar('Carlos Eduardo Lima', 'carlos@email.com', 'paciente');

  // Maria: cirurgia em 6 dias, metade do preparo feito.
  const cm = await ctl.cadastrarCirurgia(dra, {
    pacienteId: maria.id, procedimento: 'Colecistectomia por videolaparoscopia', data: dia(6), horario: '07:30', status: 'confirmada', orientacoes: ORIENTACOES,
  });
  await marcar(store, ctl, cm.id, maria.id, ['Exames entregues', 'Documentos separados'], ['Jejum antes da cirurgia', 'Higiene no dia']);
  await notificar(store, { usuarioId: maria.id, titulo: 'Responda o checklist', mensagem: 'Faltam algumas etapas do seu preparo.', tipo: 'checklist', dataHora: dia(0) + 'T21:00:00.000Z' });
  await notificar(store, { usuarioId: maria.id, titulo: 'Consulta de retorno', mensagem: 'Retorno com a Dra. Helena Costa.', tipo: 'consulta', dataHora: dia(20) + 'T13:00:00.000Z' });
  const sm = await ctl.registrarSintoma(maria, { descricao: 'Senti um pouco de náusea depois do almoço e uma dor leve do lado direito da barriga.', intensidade: 'moderada' });
  await store.update('sintomas', sm.sintoma.id, { registradoEm: horasAtras(3) });
  const sm2 = await ctl.registrarSintoma(maria, { descricao: 'Dificuldade para dormir por ansiedade com a cirurgia.', intensidade: 'leve' });
  await store.update('sintomas', sm2.sintoma.id, { registradoEm: horasAtras(30) });
  await ctl.avaliarSintoma(dra, sm2.sintoma.id, { texto: 'É comum sentir ansiedade antes da cirurgia. Evite cafeína à noite. Se piorar, fale com a equipe na consulta de pré-anestesia.' });

  // João: cirurgia em 2 dias, preparo atrasado e sintoma intenso.
  const cj = await ctl.cadastrarCirurgia(dra, {
    pacienteId: joao.id, procedimento: 'Herniorrafia inguinal', data: dia(2), horario: '13:00', status: 'agendada', orientacoes: ORIENTACOES.slice(0, 3),
  });
  await marcar(store, ctl, cj.id, joao.id, ['Exames entregues'], []);
  const sj = await ctl.registrarSintoma(joao, { descricao: 'Dor forte na região da hérnia desde a manhã, não melhora deitado.', intensidade: 'intensa' });
  await store.update('sintomas', sj.sintoma.id, { registradoEm: horasAtras(1) });

  // Ana: tudo pronto.
  const ca = await ctl.cadastrarCirurgia(dra, {
    pacienteId: ana.id, procedimento: 'Artroscopia de joelho', data: dia(1), horario: '09:00', status: 'confirmada', orientacoes: ORIENTACOES.slice(0, 4),
  });
  await marcar(store, ctl, ca.id, ana.id, ITENS_TODOS, ORIENTACOES.map((o) => o.titulo));
}

const ITENS_TODOS = ['Exames entregues', 'Documentos separados', 'Jejum iniciado', 'Acompanhante definido'];

async function marcar(store, ctl, cirurgiaId, pacienteId, itens, orientacoes) {
  for (const o of await store.find('orientacoes', { cirurgiaId })) {
    if (orientacoes.includes(o.titulo)) await ctl.confirmarOrientacao(pacienteId, o.id);
  }
  for (const i of await store.find('checklist', { cirurgiaId })) {
    if (itens.includes(i.titulo)) await ctl.marcarItem(pacienteId, i.id, true);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await import('./env.js');
  const { criarStore } = await import('./store.js');
  const store = await criarStore();
  await semear(store);
  console.log(`Dados de demonstração criados. Senha de todas as contas: ${SENHA_DEMO}`);
  await store.fechar();
}
