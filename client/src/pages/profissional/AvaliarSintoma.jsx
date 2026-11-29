import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { haQuanto, NOME_INTENSIDADE } from '../../formato.js';
import { Aviso, Avatar, Botao, Campo, Carregando, ErroCarga, Selo, Tela, useDados, useToast } from '../../components/ui.jsx';
import { TOM_INTENSIDADE } from '../paciente/Sintomas.jsx';

const LIMITE = 2000;

export default function AvaliarSintoma() {
  const { id } = useParams();
  const navegar = useNavigate();
  const toast = useToast();
  const { dados: s, erro, carregando, recarregar, setDados } = useDados(() => api(`/profissional/sintomas/${id}`), [id]);
  const [texto, setTexto] = useState('');
  const [erroTexto, setErroTexto] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const ref = useRef(null);
  useEffect(() => { setTexto(''); setErroTexto(null); }, [id]);

  async function registrar(e) {
    e.preventDefault();
    if (salvando) return;
    if (!texto.trim()) {
      setErroTexto('Escreva a avaliação antes de registrar.');
      ref.current?.focus();
      return;
    }
    setSalvando(true);
    try {
      const atualizado = await api(`/profissional/sintomas/${id}/avaliacao`, { metodo: 'POST', corpo: { texto } });
      setDados(atualizado);
      toast('Avaliação registrada. O paciente foi avisado.');
      // segue para o próximo sintoma pendente, se houver
      const pendentes = await api('/profissional/sintomas?status=novo');
      if (pendentes.length) navegar(`/profissional/sintomas/${pendentes[0].id}`, { replace: true });
    } catch (err) {
      if (err.campos?.texto) setErroTexto(err.campos.texto);
      else toast(err.message, 'erro');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Tela titulo="Avaliar sintomas" voltar="/profissional/sintomas">
      {carregando && !s && <Carregando linhas={2} altura={150} />}
      {erro && <ErroCarga erro={erro} tentar={recarregar} />}
      {s && (
        <>
          <article className="cartao" aria-labelledby="pac">
            <div className="sintoma-cartao__topo">
              <div className="pessoa">
                <Avatar nome={s.paciente?.nome} />
                <div>
                  <h2 id="pac" style={{ fontSize: 19 }}>
                    <Link to={`/profissional/pacientes/${s.pacienteId}`} style={{ color: 'inherit' }}>{s.paciente?.nome}</Link>
                  </h2>
                  <p className="meta">Registrado em {new Date(s.registradoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} ({haQuanto(s.registradoEm)})</p>
                </div>
              </div>
            </div>
            <div style={{ marginTop: 12 }}>
              <Selo tom={TOM_INTENSIDADE[s.intensidade]} icone={s.intensidade === 'intensa' ? 'alerta' : undefined}>
                Intensidade: {NOME_INTENSIDADE[s.intensidade]}
              </Selo>
            </div>
            <blockquote className="citacao">{s.descricao}</blockquote>
          </article>

          {s.avaliacao ? (
            <div className="mt">
              <Aviso tom="sucesso" titulo={`Avaliado por ${s.avaliacao.profissionalNome}, ${haQuanto(s.avaliacao.avaliadoEm)}`}>
                <p style={{ marginTop: 4 }}>{s.avaliacao.texto}</p>
              </Aviso>
              <div className="mt">
                <Botao variante="secundario" onClick={() => navegar('/profissional/sintomas')}>Voltar para a lista</Botao>
              </div>
            </div>
          ) : (
            <form className="mt" onSubmit={registrar} noValidate>
              <Campo
                rotulo="Avaliação do profissional"
                ajuda="O paciente vai ler esta resposta. Use linguagem simples."
                erro={erroTexto}
                contador={<span className="campo__contador">{texto.length}/{LIMITE}</span>}
              >
                {(p) => (
                  <textarea {...p} ref={ref} className="entrada" maxLength={LIMITE} placeholder="Escreva a avaliação e a orientação ao paciente"
                    value={texto} onChange={(e) => { setTexto(e.target.value); setErroTexto(null); }} />
                )}
              </Campo>
              <Botao type="submit" carregando={salvando}>{salvando ? 'Registrando…' : 'Registrar avaliação'}</Botao>
            </form>
          )}
        </>
      )}
    </Tela>
  );
}
