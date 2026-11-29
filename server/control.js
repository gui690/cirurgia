// CirurgiaControl — regras de negócio. A interface (boundary) nunca acessa as entidades
// diretamente: as rotas chamam este módulo, que conversa com a camada de dados.
import { ErroHttp, validar, texto, DATA_RE, HORA_RE, EMAIL_RE } from './validacao.js';
import { gerarHash, PERFIS, usuarioPublico } from './auth.js';
import { notificar } from './notificacoes.js';

export const INTENSIDADES = ['leve', 'moderada', 'intensa'];
export const STATUS_CIRURGIA = ['agendada', 'confirmada', 'realizada', 'cancelada'];
export const ITENS_CHECKLIST_PADRAO = [
  'Exames entregues',
  'Documentos separados',
  'Jejum iniciado',
  'Acompanhante definido',
];
const ITEM_ORIENTACOES = 'Orientações confirmadas';

const agora = () => new Date().toISOString();
const porData = (campo, dir = 1) => (a, b) => (a[campo] < b[campo] ? -dir : a[campo] > b[campo] ? dir : 0);

export function criarControle(store) {
  // ---------- Cirurgia / orientações / checklist ----------
  async function cirurgiaAtual(pacienteId) {
    const lista = (await store.find('cirurgias', { pacienteId })).filter((c) => c.status !== 'cancelada');
    if (!lista.length) return null;
    const hoje = new Date().toISOString().slice(0, 10);
    const futuras = lista.filter((c) => c.data >= hoje).sort(porData('data'));
    return futuras[0] ?? lista.sort(porData('data', -1))[0];
  }

  async function checklistDe(cirurgiaId) {
    const itens = (await store.find('checklist', { cirurgiaId })).sort((a, b) => a.ordem - b.ordem);
    const concluidos = itens.filter((i) => i.concluido).length;
    return {
      itens,
      concluidos,
      total: itens.length,
      percentual: itens.length ? Math.round((concluidos / itens.length) * 100) : 0,
    };
  }

  // O item "Orientações confirmadas" é calculado: fica OK quando todas estiverem confirmadas.
  async function sincronizarItemOrientacoes(cirurgiaId) {
    const orientacoes = await store.find('orientacoes', { cirurgiaId });
    const item = await store.findOne('checklist', { cirurgiaId, automatico: true });
    if (!item) return;
    const concluido = orientacoes.length > 0 && orientacoes.every((o) => o.status === 'confirmada');
    if (item.concluido !== concluido) {
      await store.update('checklist', item.id, { concluido, concluidoEm: concluido ? agora() : null });
    }
  }

  async function cadastrarCirurgia(profissional, dados) {
    const pacienteId = texto(dados.pacienteId);
    const data = texto(dados.data);
    const horario = texto(dados.horario);
    const status = texto(dados.status) || 'agendada';
    const procedimento = texto(dados.procedimento);
    const orientacoes = (Array.isArray(dados.orientacoes) ? dados.orientacoes : [])
      .map((o) => ({ titulo: texto(o?.titulo), descricao: texto(o?.descricao) }))
      .filter((o) => o.titulo || o.descricao);

    const paciente = pacienteId ? await store.findOne('usuarios', { id: pacienteId, perfil: 'paciente' }) : null;
    validar({
      pacienteId: !pacienteId ? 'Selecione o paciente.' : !paciente ? 'Paciente não encontrado.' : null,
      data: !data ? 'Informe a data.' : !DATA_RE.test(data) || isNaN(Date.parse(data)) ? 'Data inválida.' : null,
      horario: !horario ? 'Informe o horário.' : !HORA_RE.test(horario) ? 'Use o formato 00:00.' : null,
      status: !STATUS_CIRURGIA.includes(status) ? 'Status inválido.' : null,
      orientacoes: orientacoes.some((o) => !o.titulo) ? 'Toda orientação precisa de um título.' : null,
    });

    const cirurgia = await store.insert('cirurgias', {
      pacienteId,
      profissionalId: profissional.id,
      procedimento: procedimento || 'Procedimento cirúrgico',
      data,
      horario,
      status,
      criadaEm: agora(),
    });

    for (const [i, o] of orientacoes.entries()) {
      await store.insert('orientacoes', {
        cirurgiaId: cirurgia.id,
        pacienteId,
        titulo: o.titulo,
        descricao: o.descricao,
        ordem: i,
        status: 'pendente',
        confirmadaEm: null,
      });
    }

    const itens = [...ITENS_CHECKLIST_PADRAO.slice(0, 2), ITEM_ORIENTACOES, ...ITENS_CHECKLIST_PADRAO.slice(2)];
    for (const [ordem, titulo] of itens.entries()) {
      await store.insert('checklist', {
        cirurgiaId: cirurgia.id,
        pacienteId,
        titulo,
        ordem,
        concluido: false,
        concluidoEm: null,
        automatico: titulo === ITEM_ORIENTACOES,
      });
    }

    // Lembretes automáticos (UC90) via serviço de notificação (API10).
    const dataCirurgia = new Date(`${data}T${horario}:00`);
    const vespera = new Date(dataCirurgia);
    vespera.setDate(vespera.getDate() - 1);
    vespera.setHours(20, 0, 0, 0);
    if (orientacoes.length) {
      await notificar(store, {
        usuarioId: pacienteId,
        titulo: 'Confirme as orientações',
        mensagem: 'Sua equipe cadastrou orientações para a sua cirurgia. Leia e confirme cada uma.',
        tipo: 'orientacao',
        dataHora: agora(),
      });
    }
    await notificar(store, {
      usuarioId: pacienteId,
      titulo: 'Siga a orientação de jejum',
      mensagem: 'Confira na lista de orientações o horário de início do jejum.',
      tipo: 'jejum',
      dataHora: vespera.toISOString(),
    });
    await notificar(store, {
      usuarioId: pacienteId,
      titulo: 'Dia da sua cirurgia',
      mensagem: `Chegue com antecedência. Horário marcado: ${horario}.`,
      tipo: 'cirurgia',
      dataHora: dataCirurgia.toISOString(),
    });

    await sincronizarItemOrientacoes(cirurgia.id);
    return cirurgia;
  }

  async function listarOrientacoes(pacienteId) {
    const cirurgia = await cirurgiaAtual(pacienteId);
    if (!cirurgia) return { cirurgia: null, orientacoes: [] };
    const orientacoes = (await store.find('orientacoes', { cirurgiaId: cirurgia.id })).sort((a, b) => a.ordem - b.ordem);
    return { cirurgia, orientacoes };
  }

  async function confirmarOrientacao(pacienteId, id) {
    const orientacao = await store.findOne('orientacoes', { id, pacienteId });
    if (!orientacao) throw new ErroHttp(404, 'Orientação não encontrada.');
    if (orientacao.status === 'confirmada') return orientacao; // idempotente: evita duplicidade
    const atualizada = await store.update('orientacoes', id, { status: 'confirmada', confirmadaEm: agora() });
    await sincronizarItemOrientacoes(orientacao.cirurgiaId);
    return atualizada;
  }

  async function checklistPaciente(pacienteId) {
    const cirurgia = await cirurgiaAtual(pacienteId);
    if (!cirurgia) return { cirurgia: null, itens: [], concluidos: 0, total: 0, percentual: 0 };
    return { cirurgia, ...(await checklistDe(cirurgia.id)) };
  }

  async function marcarItem(pacienteId, id, concluido) {
    const item = await store.findOne('checklist', { id, pacienteId });
    if (!item) throw new ErroHttp(404, 'Etapa não encontrada.');
    if (item.automatico) {
      throw new ErroHttp(409, 'Esta etapa é concluída automaticamente quando todas as orientações forem confirmadas.');
    }
    await store.update('checklist', id, { concluido: !!concluido, concluidoEm: concluido ? agora() : null });
    return checklistDe(item.cirurgiaId);
  }

  // ---------- Sintomas ----------
  async function registrarSintoma(paciente, dados) {
    const descricao = texto(dados.descricao);
    const intensidade = texto(dados.intensidade).toLowerCase();
    validar({
      descricao: !descricao
        ? 'Descreva o que está sentindo.'
        : descricao.length > 1000
          ? 'Use no máximo 1000 caracteres.'
          : null,
      intensidade: !INTENSIDADES.includes(intensidade) ? 'Escolha a intensidade.' : null,
    });

    // Evita envio duplicado: mesmo texto e intensidade nos últimos 60 segundos.
    const recentes = await store.find('sintomas', { pacienteId: paciente.id });
    const duplicado = recentes.find(
      (s) => s.descricao === descricao && s.intensidade === intensidade && Date.now() - Date.parse(s.registradoEm) < 60_000
    );
    if (duplicado) return { sintoma: duplicado, duplicado: true };

    const cirurgia = await cirurgiaAtual(paciente.id);
    const sintoma = await store.insert('sintomas', {
      pacienteId: paciente.id,
      cirurgiaId: cirurgia?.id ?? null,
      descricao,
      intensidade,
      registradoEm: agora(),
      status: 'novo',
      avaliacao: null,
    });

    // Sintoma intenso gera alerta imediato ao profissional responsável.
    if (intensidade === 'intensa' && cirurgia?.profissionalId) {
      await notificar(store, {
        usuarioId: cirurgia.profissionalId,
        titulo: `Sintoma intenso: ${paciente.nome}`,
        mensagem: descricao.slice(0, 140),
        tipo: 'alerta',
        dataHora: agora(),
        referencia: { tipo: 'sintoma', id: sintoma.id },
      });
    }
    return { sintoma, duplicado: false };
  }

  const sintomasDoPaciente = async (pacienteId) =>
    (await store.find('sintomas', { pacienteId })).sort(porData('registradoEm', -1));

  async function comPaciente(sintoma) {
    const p = await store.findOne('usuarios', { id: sintoma.pacienteId });
    return { ...sintoma, paciente: p ? { id: p.id, nome: p.nome } : null };
  }

  async function listarSintomas({ status } = {}) {
    const filtro = status ? { status } : {};
    const lista = await store.find('sintomas', filtro);
    const peso = { intensa: 0, moderada: 1, leve: 2 };
    lista.sort((a, b) =>
      a.status !== b.status
        ? a.status === 'novo' ? -1 : 1
        : a.status === 'novo' && peso[a.intensidade] !== peso[b.intensidade]
          ? peso[a.intensidade] - peso[b.intensidade]
          : porData('registradoEm', -1)(a, b)
    );
    return Promise.all(lista.map(comPaciente));
  }

  async function obterSintoma(id) {
    const sintoma = await store.findOne('sintomas', { id });
    if (!sintoma) throw new ErroHttp(404, 'Sintoma não encontrado.');
    return comPaciente(sintoma);
  }

  async function avaliarSintoma(profissional, id, dados) {
    const textoAvaliacao = texto(dados.texto);
    validar({
      texto: !textoAvaliacao
        ? 'Escreva a avaliação antes de registrar.'
        : textoAvaliacao.length > 2000
          ? 'Use no máximo 2000 caracteres.'
          : null,
    });
    const sintoma = await store.findOne('sintomas', { id });
    if (!sintoma) throw new ErroHttp(404, 'Sintoma não encontrado.');
    const atualizado = await store.update('sintomas', id, {
      status: 'avaliado',
      avaliacao: {
        texto: textoAvaliacao,
        profissionalId: profissional.id,
        profissionalNome: profissional.nome,
        avaliadoEm: agora(),
      },
    });
    // O paciente vê a avaliação e recebe um lembrete avisando.
    await notificar(store, {
      usuarioId: sintoma.pacienteId,
      titulo: 'Sua equipe avaliou um sintoma',
      mensagem: 'Abra "Registrar sintomas" para ler a resposta.',
      tipo: 'avaliacao',
      dataHora: agora(),
      referencia: { tipo: 'sintoma', id },
    });
    return comPaciente(atualizado);
  }

  // ---------- Lembretes ----------
  async function lembretes(usuarioId) {
    return (await store.find('lembretes', { usuarioId })).sort(porData('dataHora'));
  }

  async function marcarLembreteLido(usuarioId, id) {
    const l = await store.findOne('lembretes', { id, usuarioId });
    if (!l) throw new ErroHttp(404, 'Lembrete não encontrado.');
    return store.update('lembretes', id, { lido: true });
  }

  // ---------- Resumos ----------
  async function resumoPaciente(paciente) {
    const cirurgia = await cirurgiaAtual(paciente.id);
    const checklist = cirurgia ? await checklistDe(cirurgia.id) : null;
    const orientacoes = cirurgia ? await store.find('orientacoes', { cirurgiaId: cirurgia.id }) : [];
    const todos = await lembretes(paciente.id);
    const limite = Date.now() - 12 * 3600_000;
    const proximo = todos.find((l) => Date.parse(l.dataHora) >= limite) ?? null;
    const sintomas = await sintomasDoPaciente(paciente.id);
    return {
      cirurgia,
      checklist,
      orientacoesPendentes: orientacoes.filter((o) => o.status === 'pendente').length,
      orientacoesTotal: orientacoes.length,
      lembretesNaoLidos: todos.filter((l) => !l.lido && Date.parse(l.dataHora) <= Date.now()).length,
      proximoLembrete: proximo,
      avaliacoesNovas: sintomas.filter((s) => s.avaliacao && !s.avaliacaoVista).length,
    };
  }

  async function painelProfissional({ busca = '', ordem = 'alertas' } = {}) {
    const pacientes = await store.find('usuarios', { perfil: 'paciente' });
    const termo = busca.trim().toLowerCase();
    const linhas = [];
    for (const p of pacientes) {
      if (p.ativo === false) continue;
      if (termo && !p.nome.toLowerCase().includes(termo)) continue;
      const cirurgia = await cirurgiaAtual(p.id);
      const checklist = cirurgia ? await checklistDe(cirurgia.id) : null;
      const novos = await store.find('sintomas', { pacienteId: p.id, status: 'novo' });
      linhas.push({
        paciente: { id: p.id, nome: p.nome },
        cirurgia,
        checklistPercentual: checklist?.percentual ?? null,
        sintomasNovos: novos.length,
        sintomaIntenso: novos.some((s) => s.intensidade === 'intensa'),
      });
    }
    const ordenadores = {
      alertas: (a, b) =>
        b.sintomaIntenso - a.sintomaIntenso || b.sintomasNovos - a.sintomasNovos || a.paciente.nome.localeCompare(b.paciente.nome),
      nome: (a, b) => a.paciente.nome.localeCompare(b.paciente.nome),
      data: (a, b) => (a.cirurgia?.data ?? '9999').localeCompare(b.cirurgia?.data ?? '9999'),
      progresso: (a, b) => (a.checklistPercentual ?? -1) - (b.checklistPercentual ?? -1),
    };
    linhas.sort(ordenadores[ordem] ?? ordenadores.alertas);
    const todosNovos = await store.count('sintomas', { status: 'novo' });
    return { pacientes: linhas, sintomasNovos: todosNovos };
  }

  async function detalhePaciente(id) {
    const p = await store.findOne('usuarios', { id, perfil: 'paciente' });
    if (!p) throw new ErroHttp(404, 'Paciente não encontrado.');
    const { cirurgia, orientacoes } = await listarOrientacoes(id);
    const checklist = cirurgia ? await checklistDe(cirurgia.id) : null;
    return {
      paciente: usuarioPublico(p),
      cirurgia,
      orientacoes,
      checklist,
      sintomas: await sintomasDoPaciente(id),
    };
  }

  // ---------- Usuários (administrador) ----------
  async function listarUsuarios({ busca = '', perfil = '' } = {}) {
    const termo = busca.trim().toLowerCase();
    return (await store.find('usuarios', perfil ? { perfil } : {}))
      .filter((u) => !termo || u.nome.toLowerCase().includes(termo) || u.email.includes(termo))
      .sort((a, b) => a.nome.localeCompare(b.nome))
      .map(usuarioPublico);
  }

  async function salvarUsuario(dados, id = null) {
    const nome = texto(dados.nome);
    const email = texto(dados.email).toLowerCase();
    const perfil = texto(dados.perfil);
    const senha = typeof dados.senha === 'string' ? dados.senha : '';
    const telefone = texto(dados.telefone);
    const existente = id ? await store.findOne('usuarios', { id }) : null;
    if (id && !existente) throw new ErroHttp(404, 'Usuário não encontrado.');
    const outro = email ? await store.findOne('usuarios', { email }) : null;

    validar({
      nome: !nome ? 'Informe o nome.' : null,
      email: !email
        ? 'Informe o e-mail.'
        : !EMAIL_RE.test(email)
          ? 'E-mail em formato inválido.'
          : outro && outro.id !== id
            ? 'Já existe um usuário com este e-mail.'
            : null,
      perfil: !PERFIS.includes(perfil) ? 'Escolha o perfil.' : null,
      senha:
        !id && !senha
          ? 'Defina uma senha inicial.'
          : senha && senha.length < 8
            ? 'A senha precisa ter ao menos 8 caracteres.'
            : null,
    });

    const base = { nome, email, perfil, telefone };
    if (senha) base.senhaHash = await gerarHash(senha);
    if (id) return usuarioPublico(await store.update('usuarios', id, base));
    return usuarioPublico(await store.insert('usuarios', { ...base, ativo: true, criadoEm: agora() }));
  }

  async function alterarAtivo(adminId, id, ativo) {
    if (id === adminId && !ativo) throw new ErroHttp(409, 'Você não pode desativar a própria conta.');
    const u = await store.update('usuarios', id, { ativo: !!ativo });
    if (!u) throw new ErroHttp(404, 'Usuário não encontrado.');
    return usuarioPublico(u);
  }

  return {
    cirurgiaAtual,
    cadastrarCirurgia,
    listarOrientacoes,
    confirmarOrientacao,
    checklistPaciente,
    marcarItem,
    registrarSintoma,
    sintomasDoPaciente,
    listarSintomas,
    obterSintoma,
    avaliarSintoma,
    lembretes,
    marcarLembreteLido,
    resumoPaciente,
    painelProfissional,
    detalhePaciente,
    listarUsuarios,
    salvarUsuario,
    alterarAtivo,
  };
}
