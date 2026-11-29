import { useRef, useState } from 'react';
import { api } from '../../api.js';
import { haQuanto, NOME_INTENSIDADE } from '../../formato.js';
import { AvisoEmergencia, Aviso, Botao, Campo, Selo, Tela, useDados, useToast } from '../../components/ui.jsx';

const LIMITE = 1000;
const OPCOES = [
  { valor: 'leve', rotulo: 'Leve', apoio: 'Incomoda pouco', barras: 1 },
  { valor: 'moderada', rotulo: 'Moderada', apoio: 'Atrapalha o dia', barras: 2 },
  { valor: 'intensa', rotulo: 'Intensa', apoio: 'Muito forte', barras: 3 },
];
export const TOM_INTENSIDADE = { leve: 'azul', moderada: 'ambar', intensa: 'vermelho' };

export default function Sintomas() {
  const toast = useToast();
  const [descricao, setDescricao] = useState('');
  const [intensidade, setIntensidade] = useState('');
  const [erros, setErros] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(null);
  const refDescricao = useRef(null);
  const historico = useDados(() => api('/paciente/sintomas'));

  async function enviar(e) {
    e.preventDefault();
    if (enviando) return;
    const novos = {
      descricao: !descricao.trim() ? 'Descreva o que está sentindo.' : null,
      intensidade: !intensidade ? 'Escolha a intensidade.' : null,
    };
    setErros(novos);
    if (novos.descricao || novos.intensidade) {
      if (novos.descricao) refDescricao.current?.focus();
      return;
    }
    setEnviando(true);
    try {
      const r = await api('/paciente/sintomas', { metodo: 'POST', corpo: { descricao, intensidade } });
      setEnviado(r.sintoma);
      setDescricao('');
      setIntensidade('');
      toast(r.duplicado ? 'Este sintoma já tinha sido enviado.' : 'Sintoma enviado para a sua equipe.');
      historico.recarregar(true);
    } catch (err) {
      if (err.campos && Object.keys(err.campos).length) setErros(err.campos);
      else toast(err.message, 'erro');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Tela titulo="Registrar sintomas" voltar="/paciente">
      {enviado && (
        <div style={{ marginBottom: 20 }}>
          <Aviso tom="sucesso" titulo="Sintoma enviado." papel="status">
            {enviado.intensidade === 'intensa'
              ? 'Sua equipe foi avisada na hora. Se piorar, não espere a resposta: procure atendimento.'
              : 'Sua equipe vai ler e responder aqui mesmo. Você recebe um lembrete quando houver resposta.'}
          </Aviso>
        </div>
      )}

      <form onSubmit={enviar} noValidate>
        <Campo
          rotulo="O que você está sentindo?"
          erro={erros.descricao}
          contador={<span className="campo__contador">{descricao.length}/{LIMITE}</span>}
        >
          {(p) => (
            <textarea
              {...p}
              ref={refDescricao}
              className="entrada"
              maxLength={LIMITE}
              placeholder="Ex.: dor de cabeça desde ontem à noite, que melhora quando deito."
              value={descricao}
              onChange={(e) => { setDescricao(e.target.value); setEnviado(null); if (erros.descricao) setErros((x) => ({ ...x, descricao: null })); }}
            />
          )}
        </Campo>

        <fieldset className={`intensidade${erros.intensidade ? ' intensidade--erro' : ''}`} aria-describedby={erros.intensidade ? 'erro-int' : undefined}>
          <legend>Intensidade</legend>
          {OPCOES.map((o) => (
            <label key={o.valor}>
              <input
                type="radio"
                name="intensidade"
                value={o.valor}
                checked={intensidade === o.valor}
                onChange={() => { setIntensidade(o.valor); setEnviado(null); setErros((x) => ({ ...x, intensidade: null })); }}
              />
              <span>
                <span className="intensidade__barras" aria-hidden="true">
                  {[1, 2, 3].map((n) => <i key={n} className={n <= o.barras ? 'on' : ''} />)}
                </span>
                {o.rotulo}
                <small>{o.apoio}</small>
              </span>
            </label>
          ))}
        </fieldset>
        {erros.intensidade && <p id="erro-int" className="campo__erro" role="alert" style={{ marginTop: 8 }}>{erros.intensidade}</p>}

        {intensidade === 'intensa' && (
          <div style={{ marginTop: 16 }}>
            <Aviso tom="erro" titulo="Sintoma intenso avisa sua equipe na hora.">
              Se for falta de ar, dor no peito, sangramento ou desmaio, ligue 192 agora.
            </Aviso>
          </div>
        )}

        <div style={{ marginTop: 22 }}>
          <Botao type="submit" variante="confirmar" carregando={enviando}>{enviando ? 'Enviando…' : 'Enviar'}</Botao>
        </div>
      </form>

      <div className="mt">
        <AvisoEmergencia />
      </div>

      {historico.dados?.length > 0 && (
        <section aria-labelledby="hist">
          <h2 id="hist" className="secao-titulo">Enviados</h2>
          <ul className="lista historico-sintoma">
            {historico.dados.map((s) => (
              <li key={s.id} className="cartao">
                <div className="sintoma-cartao__topo">
                  <Selo tom={TOM_INTENSIDADE[s.intensidade]}>Intensidade: {NOME_INTENSIDADE[s.intensidade]}</Selo>
                  <span className="meta">{haQuanto(s.registradoEm)}</span>
                </div>
                <p style={{ marginTop: 10 }}>{s.descricao}</p>
                {s.avaliacao ? (
                  <div className="avaliacao">
                    <p className="avaliacao__autor">
                      Resposta de {s.avaliacao.profissionalNome}
                      {s.avaliacaoNova && <Selo tom="verde">Nova</Selo>}
                    </p>
                    <p>{s.avaliacao.texto}</p>
                  </div>
                ) : (
                  <p className="meta" style={{ marginTop: 8 }}>Aguardando avaliação da equipe</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </Tela>
  );
}
