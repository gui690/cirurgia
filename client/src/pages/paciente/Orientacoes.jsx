import { useState } from 'react';
import { api } from '../../api.js';
import { haQuanto } from '../../formato.js';
import { Botao, Carregando, ErroCarga, Progresso, Selo, Tela, Vazio, useDados, useToast } from '../../components/ui.jsx';

export default function Orientacoes() {
  const toast = useToast();
  const { dados, erro, carregando, recarregar, setDados } = useDados(() => api('/paciente/orientacoes'));
  const [selecionada, setSelecionada] = useState(null);
  const [confirmando, setConfirmando] = useState(false);

  const lista = dados?.orientacoes ?? [];
  const pendentes = lista.filter((o) => o.status === 'pendente');
  const atual = lista.find((o) => o.id === selecionada);
  const podeConfirmar = atual?.status === 'pendente';

  async function confirmar() {
    if (!podeConfirmar || confirmando) return;
    setConfirmando(true);
    try {
      const nova = await api(`/paciente/orientacoes/${atual.id}/confirmar`, { metodo: 'POST' });
      setDados((d) => ({ ...d, orientacoes: d.orientacoes.map((o) => (o.id === nova.id ? nova : o)) }));
      toast(`Orientação confirmada: ${nova.titulo}`);
      const proxima = lista.find((o) => o.status === 'pendente' && o.id !== nova.id);
      setSelecionada(proxima?.id ?? null);
      if (!proxima) toast('Todas as orientações foram confirmadas. Seu checklist foi atualizado.');
    } catch (e) {
      toast(e.message, 'erro');
    } finally {
      setConfirmando(false);
    }
  }

  return (
    <Tela
      titulo="Orientações"
      voltar="/paciente"
      acao={lista.length > 0 && pendentes.length > 0 && (
        <>
          <Botao variante="confirmar" icone="check" onClick={confirmar} carregando={confirmando} disabled={!podeConfirmar}>
            Confirmar orientação
          </Botao>
          <span className="dica" aria-live="polite">
            {podeConfirmar ? `Você confirma que leu e entendeu: ${atual.titulo}` : 'Toque em uma orientação pendente para ler e confirmar'}
          </span>
        </>
      )}
    >
      {carregando && !dados && <Carregando />}
      {erro && <ErroCarga erro={erro} tentar={recarregar} />}
      {dados && lista.length === 0 && (
        <Vazio icone="documento" titulo="Nenhuma orientação por enquanto">
          Assim que sua equipe cadastrar as orientações da cirurgia, elas aparecem aqui.
        </Vazio>
      )}
      {lista.length > 0 && (
        <>
          <div style={{ marginBottom: 20 }}>
            <Progresso rotulo="Confirmadas" atual={lista.length - pendentes.length} total={lista.length} />
          </div>
          <ul className="lista">
            {lista.map((o) => {
              const aberta = o.id === selecionada;
              const ok = o.status === 'confirmada';
              return (
                <li key={o.id}>
                  <button
                    className={`cartao cartao-acao orientacao${ok ? ' orientacao--confirmada' : ''}`}
                    aria-pressed={aberta}
                    aria-expanded={aberta}
                    onClick={() => setSelecionada(aberta ? null : o.id)}
                  >
                    <div className="orientacao__topo">
                      <h3>{o.titulo}</h3>
                      {ok ? <Selo tom="verde" icone="check">Confirmada</Selo> : <Selo tom="ambar" icone="relogio">Pendente</Selo>}
                    </div>
                    {!aberta && <p className="orientacao__resumo">{resumo(o.descricao)}</p>}
                    {aberta && (
                      <div className="orientacao__detalhe">
                        <p>{o.descricao || 'Sem descrição adicional. Em caso de dúvida, fale com a equipe.'}</p>
                        {ok && <p className="orientacao__data">Você confirmou {haQuanto(o.confirmadaEm)}.</p>}
                      </div>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          {pendentes.length === 0 && (
            <p className="apoio mt" style={{ textAlign: 'center' }}>
              Tudo confirmado. Se tiver dúvida sobre alguma orientação, fale com a equipe antes da cirurgia.
            </p>
          )}
        </>
      )}
    </Tela>
  );
}

const resumo = (t = '') => (t.length > 70 ? `${t.slice(0, 70).trimEnd()}…` : t);
