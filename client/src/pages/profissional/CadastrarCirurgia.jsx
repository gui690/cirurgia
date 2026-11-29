import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import Icone from '../../components/Icone.jsx';
import { Aviso, Botao, Campo, Tela, useDados, useToast } from '../../components/ui.jsx';

const MODELOS = [
  { titulo: 'Jejum antes da cirurgia', descricao: 'Não coma nem beba nada, nem água, nas 8 horas anteriores ao horário marcado.' },
  { titulo: 'Exames e documentos', descricao: 'Leve documento com foto, carteirinha do convênio e todos os exames pedidos.' },
  { titulo: 'Medicamentos', descricao: 'Confirme com a equipe quais remédios devem ser suspensos antes da cirurgia.' },
  { titulo: 'Higiene no dia', descricao: 'Tome banho na manhã da cirurgia. Não use cremes, maquiagem, esmalte ou joias.' },
  { titulo: 'Acompanhante', descricao: 'Venha com um adulto que possa ficar com você na alta. Você não poderá dirigir.' },
];
let seq = 0;
const nova = (m = { titulo: '', descricao: '' }) => ({ chave: ++seq, ...m });

export default function CadastrarCirurgia() {
  const navegar = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const pacientes = useDados(() => api('/profissional/pacientes'));
  const [form, setForm] = useState({ pacienteId: params.get('paciente') ?? '', procedimento: '', data: '', horario: '', status: 'agendada' });
  const [orientacoes, setOrientacoes] = useState(() => [nova(MODELOS[0]), nova(MODELOS[1])]);
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);
  const hoje = new Date().toISOString().slice(0, 10);

  const mudar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    if (erros[campo]) setErros((x) => ({ ...x, [campo]: null }));
  };
  const mudarOri = (chave, campo, valor) => {
    setOrientacoes((l) => l.map((o) => (o.chave === chave ? { ...o, [campo]: valor } : o)));
    if (erros.orientacoes) setErros((x) => ({ ...x, orientacoes: null }));
  };
  const naoUsados = MODELOS.filter((m) => !orientacoes.some((o) => o.titulo === m.titulo));

  async function salvar(e) {
    e.preventDefault();
    if (salvando) return;
    const novos = {
      pacienteId: !form.pacienteId ? 'Selecione o paciente.' : null,
      data: !form.data ? 'Informe a data.' : null,
      horario: !form.horario ? 'Informe o horário.' : null,
      orientacoes: orientacoes.some((o) => !o.titulo.trim() && o.descricao.trim()) ? 'Toda orientação precisa de um título.' : null,
    };
    setErros(novos);
    if (Object.values(novos).some(Boolean)) {
      document.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }
    setSalvando(true);
    try {
      await api('/profissional/cirurgias', {
        metodo: 'POST',
        corpo: { ...form, orientacoes: orientacoes.filter((o) => o.titulo.trim()).map(({ titulo, descricao }) => ({ titulo, descricao })) },
      });
      toast('Cirurgia salva. O paciente já pode ver as orientações.');
      navegar(`/profissional/pacientes/${form.pacienteId}`, { replace: true });
    } catch (err) {
      if (err.campos && Object.keys(err.campos).length) setErros(err.campos);
      else toast(err.message, 'erro');
      setSalvando(false);
    }
  }

  return (
    <Tela titulo="Cadastrar cirurgia" voltar>
      <form onSubmit={salvar} noValidate>
        <Campo rotulo="Paciente" erro={erros.pacienteId}>
          {(p) => (
            <select {...p} className="entrada" value={form.pacienteId} onChange={mudar('pacienteId')}>
              <option value="">{pacientes.carregando ? 'Carregando pacientes…' : 'Selecione o paciente'}</option>
              {pacientes.dados?.map((u) => <option key={u.id} value={u.id}>{u.nome} ({u.email})</option>)}
            </select>
          )}
        </Campo>
        <Campo rotulo="Procedimento" ajuda="Como o paciente vai ver no aplicativo.">
          {(p) => <input {...p} className="entrada" placeholder="Ex.: Artroscopia de joelho" value={form.procedimento} onChange={mudar('procedimento')} />}
        </Campo>
        <div className="linha-campos">
          <Campo rotulo="Data" erro={erros.data}>
            {(p) => <input {...p} className="entrada" type="date" min={hoje} value={form.data} onChange={mudar('data')} />}
          </Campo>
          <Campo rotulo="Horário" erro={erros.horario}>
            {(p) => <input {...p} className="entrada" type="time" value={form.horario} onChange={mudar('horario')} />}
          </Campo>
        </div>
        <Campo rotulo="Status">
          {(p) => (
            <select {...p} className="entrada" value={form.status} onChange={mudar('status')}>
              <option value="agendada">Agendada</option>
              <option value="confirmada">Confirmada</option>
            </select>
          )}
        </Campo>

        <h2 className="secao-titulo">Orientações da cirurgia <small>{orientacoes.length}</small></h2>
        {erros.orientacoes && <div style={{ marginBottom: 12 }}><Aviso tom="erro" papel="alert">{erros.orientacoes}</Aviso></div>}
        <ul className="lista">
          {orientacoes.map((o, i) => (
            <li key={o.chave} className="cartao orientacao-edit">
              <label className="sr-only" htmlFor={`ot-${o.chave}`}>Título da orientação {i + 1}</label>
              <input
                id={`ot-${o.chave}`}
                className="entrada"
                placeholder="Título, ex.: Jejum antes da cirurgia"
                value={o.titulo}
                aria-invalid={(!!erros.orientacoes && !o.titulo.trim()) || undefined}
                onChange={(e) => mudarOri(o.chave, 'titulo', e.target.value)}
              />
              <label className="sr-only" htmlFor={`od-${o.chave}`}>Explicação da orientação {i + 1}</label>
              <textarea
                id={`od-${o.chave}`}
                className="entrada"
                placeholder="Explique em linguagem simples o que o paciente deve fazer."
                value={o.descricao}
                onChange={(e) => mudarOri(o.chave, 'descricao', e.target.value)}
              />
              <button type="button" className="barra__botao remover" style={{ color: 'var(--vermelho)' }} aria-label={`Remover orientação ${o.titulo || i + 1}`}
                onClick={() => setOrientacoes((l) => l.filter((x) => x.chave !== o.chave))}>
                <Icone nome="lixeira" />
              </button>
            </li>
          ))}
        </ul>
        <div style={{ marginTop: 12 }}>
          <Botao type="button" variante="secundario" className="adicionar" icone="mais" onClick={() => setOrientacoes((l) => [...l, nova()])}>
            Adicionar orientação
          </Botao>
        </div>
        {naoUsados.length > 0 && (
          <div className="sugestoes" aria-label="Modelos de orientação">
            {naoUsados.map((m) => (
              <button type="button" key={m.titulo} onClick={() => setOrientacoes((l) => [...l, nova(m)])}>+ {m.titulo}</button>
            ))}
          </div>
        )}

        <p className="apoio mt">O checklist de preparo e os lembretes do paciente são criados automaticamente ao salvar.</p>
        <div style={{ marginTop: 16 }}>
          <Botao type="submit" variante="confirmar" carregando={salvando}>{salvando ? 'Salvando…' : 'Salvar cirurgia'}</Botao>
        </div>
      </form>
    </Tela>
  );
}
