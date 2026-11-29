import { Link, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { haQuanto, NOME_INTENSIDADE, NOME_STATUS_CIRURGIA, dataLonga } from '../../formato.js';
import Icone from '../../components/Icone.jsx';
import { Avatar, Carregando, ErroCarga, Progresso, Selo, Tela, Vazio, useDados } from '../../components/ui.jsx';
import { TOM_INTENSIDADE } from '../paciente/Sintomas.jsx';
import { textoData } from './Painel.jsx';

export default function PacienteDetalhe() {
  const { id } = useParams();
  const { dados: d, erro, carregando, recarregar } = useDados(() => api(`/profissional/pacientes/${id}`), [id]);

  return (
    <Tela titulo={d?.paciente.nome ?? 'Paciente'} voltar="/profissional" larga>
      {carregando && !d && <Carregando linhas={3} altura={140} />}
      {erro && <ErroCarga erro={erro} tentar={recarregar} />}
      {d && (
        <>
          <div className="pessoa">
            <Avatar nome={d.paciente.nome} />
            <div>
              <h2 className="titulo-tela" style={{ fontSize: 24 }}>{d.paciente.nome}</h2>
              <p className="apoio">{d.paciente.email}{d.paciente.telefone && ` · ${d.paciente.telefone}`}</p>
            </div>
          </div>

          {!d.cirurgia ? (
            <div className="cartao mt">
              <Vazio icone="calendario" titulo="Sem cirurgia cadastrada">
                <Link to={`/profissional/cirurgias/nova?paciente=${d.paciente.id}`}>Cadastrar cirurgia para este paciente</Link>
              </Vazio>
            </div>
          ) : (
            <div className="duas-colunas mt">
              <div className="pilha">
                <section className="cartao" aria-labelledby="cir">
                  <h3 id="cir" style={{ marginBottom: 12 }}>Cirurgia</h3>
                  <dl className="dados">
                    <dt>Procedimento</dt><dd>{d.cirurgia.procedimento}</dd>
                    <dt>Data</dt><dd>{dataLonga(d.cirurgia.data)}, {d.cirurgia.horario}</dd>
                    <dt>Status</dt><dd>{NOME_STATUS_CIRURGIA[d.cirurgia.status]}</dd>
                  </dl>
                  <p className="meta" style={{ marginTop: 10 }}>{textoData(d.cirurgia)}</p>
                </section>

                <section className="cartao" aria-labelledby="pre">
                  <h3 id="pre" style={{ marginBottom: 12 }}>Pré-condições</h3>
                  <Progresso rotulo="Checklist" atual={d.checklist.concluidos} total={d.checklist.total} />
                  <ul className="lista" style={{ gap: 0, marginTop: 8 }}>
                    {d.checklist.itens.map((i) => (
                      <li key={i.id} className="linha-simples">
                        <span>{i.titulo}</span>
                        {i.concluido ? <Selo tom="verde" icone="check">OK</Selo> : <Selo tom="ambar">Falta</Selo>}
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="cartao" aria-labelledby="ori">
                  <h3 id="ori" style={{ marginBottom: 4 }}>Orientações</h3>
                  <ul className="lista" style={{ gap: 0 }}>
                    {d.orientacoes.map((o) => (
                      <li key={o.id} className="linha-simples">
                        <span>{o.titulo}</span>
                        {o.status === 'confirmada' ? <Selo tom="verde" icone="check">Confirmada</Selo> : <Selo tom="ambar" icone="relogio">Pendente</Selo>}
                      </li>
                    ))}
                    {d.orientacoes.length === 0 && <li className="apoio">Nenhuma orientação cadastrada.</li>}
                  </ul>
                </section>
              </div>

              <section aria-labelledby="sin">
                <h3 id="sin" className="secao-titulo" style={{ marginTop: 0 }}>Sintomas registrados</h3>
                {d.sintomas.length === 0 && <div className="cartao"><p className="apoio">O paciente ainda não registrou sintomas.</p></div>}
                <ul className="lista">
                  {d.sintomas.map((s) => (
                    <li key={s.id}>
                      <Link to={`/profissional/sintomas/${s.id}`} className="cartao cartao-acao">
                        <div className="sintoma-cartao__topo">
                          <Selo tom={TOM_INTENSIDADE[s.intensidade]}>Intensidade: {NOME_INTENSIDADE[s.intensidade]}</Selo>
                          {s.status === 'novo' ? <Selo tom="ambar">A avaliar</Selo> : <Selo tom="verde" icone="check">Avaliado</Selo>}
                        </div>
                        <p style={{ marginTop: 10 }}>{s.descricao}</p>
                        <p className="meta" style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between' }}>
                          Registrado {haQuanto(s.registradoEm)} <Icone nome="seta" tamanho={18} />
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        </>
      )}
    </Tela>
  );
}
