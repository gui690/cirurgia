import { useEffect } from 'react';
import { api } from '../../api.js';
import { quando } from '../../formato.js';
import Icone from '../../components/Icone.jsx';
import { Carregando, ErroCarga, Selo, Tela, Vazio, useDados } from '../../components/ui.jsx';

const ICONE_TIPO = { orientacao: 'documento', checklist: 'checklist', avaliacao: 'estetoscopio', cirurgia: 'calendario', consulta: 'calendario', jejum: 'relogio' };

export default function Lembretes() {
  const { dados, erro, carregando, recarregar } = useDados(() => api('/paciente/lembretes'));

  // Ao abrir a lista, os lembretes que já chegaram passam a contar como lidos.
  useEffect(() => {
    if (!dados) return;
    const agora = Date.now();
    dados.filter((l) => !l.lido && Date.parse(l.dataHora) <= agora)
      .forEach((l) => api(`/paciente/lembretes/${l.id}/lido`, { metodo: 'POST' }).catch(() => {}));
  }, [dados]);

  const agora = Date.now();
  const limite = agora - 12 * 3600_000;
  const proximos = (dados ?? []).filter((l) => Date.parse(l.dataHora) >= limite);
  const anteriores = (dados ?? []).filter((l) => Date.parse(l.dataHora) < limite).reverse();
  const destaque = proximos[0]?.id;

  return (
    <Tela titulo="Lembretes" voltar="/paciente">
      {carregando && !dados && <Carregando linhas={4} altura={80} />}
      {erro && <ErroCarga erro={erro} tentar={recarregar} />}
      {dados?.length === 0 && (
        <Vazio icone="sino" titulo="Nenhum lembrete">Quando a equipe enviar avisos sobre o seu preparo, eles aparecem aqui.</Vazio>
      )}
      {proximos.length > 0 && (
        <>
          <h2 className="grupo-titulo">Próximos</h2>
          <ul className="lista">
            {proximos.map((l) => <Lembrete key={l.id} l={l} destaque={l.id === destaque} />)}
          </ul>
        </>
      )}
      {anteriores.length > 0 && (
        <>
          <h2 className="grupo-titulo">Anteriores</h2>
          <ul className="lista">
            {anteriores.map((l) => <Lembrete key={l.id} l={l} passado />)}
          </ul>
        </>
      )}
    </Tela>
  );
}

function Lembrete({ l, destaque, passado }) {
  const novo = !l.lido && Date.parse(l.dataHora) <= Date.now();
  return (
    <li className={`cartao lembrete${destaque ? ' lembrete--proximo' : ''}${passado ? ' lembrete--passado' : ''}`}>
      <span className="lembrete__icone"><Icone nome={ICONE_TIPO[l.tipo] ?? 'sino'} /></span>
      <div style={{ flex: 1 }}>
        <h3>{l.titulo}</h3>
        <p className="lembrete__quando">
          {quando(l.dataHora)}
          {destaque && <Selo tom="roxo">Mais próximo</Selo>}
          {novo && <Selo tom="ambar">Novo</Selo>}
        </p>
        {l.mensagem && <p className="lembrete__msg">{l.mensagem}</p>}
      </div>
    </li>
  );
}
