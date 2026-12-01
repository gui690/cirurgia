import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { useSessao } from '../../sessao.jsx';
import { diasAte, dataLonga, primeiroNome, quando } from '../../formato.js';
import Icone from '../../components/Icone.jsx';
import { Carregando, ErroCarga, Tela, useDados } from '../../components/ui.jsx';
import { Logo } from '../../components/Icone.jsx';

function saudacao() {
  const h = new Date().getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

function Contagem({ cirurgia }) {
  const dias = diasAte(cirurgia.data);
  if (dias > 0) {
    return (
      <div className="trilha__contagem">
        <span className="trilha__dias">{dias}</span>
        <span className="trilha__dias-rotulo">
          <strong>{dias === 1 ? 'dia para a cirurgia' : 'dias para a cirurgia'}</strong>
          <span>{dataLonga(cirurgia.data)}, às {cirurgia.horario}</span>
        </span>
      </div>
    );
  }
  return (
    <div className="trilha__contagem">
      <span className="trilha__dias-rotulo">
        <strong style={{ fontSize: 24 }}>{dias === 0 ? 'Hoje é o dia da sua cirurgia' : 'Cirurgia realizada'}</strong>
        <span>{dias === 0 ? `Horário marcado: ${cirurgia.horario}` : 'Continue registrando como você se sente na recuperação.'}</span>
      </span>
    </div>
  );
}

function Trilha({ checklist }) {
  const total = checklist.itens.length;
  const ultimoOk = checklist.itens.reduce((acc, it, i) => (it.concluido ? i : acc), -1);
  const largura = total > 1 && ultimoOk > 0 ? `calc((100% - 24px) * ${ultimoOk / (total - 1)})` : '0px';
  const proxima = checklist.itens.find((it) => !it.concluido);
  return (
    <>
      <ol className="trilha__passos" aria-label={`Preparo: ${checklist.concluidos} de ${total} etapas concluídas`}>
        <span className="trilha__linha" style={{ width: largura }} aria-hidden="true" />
        {checklist.itens.map((it) => (
          <li key={it.id} className={`trilha__passo${it.concluido ? ' trilha__passo--ok' : ''}`} title={it.titulo}>
            <span className="trilha__marca" aria-hidden="true">{it.concluido && <Icone nome="check" tamanho={14} />}</span>
            <span className="sr-only">{it.titulo}: {it.concluido ? 'OK' : 'falta'}</span>
          </li>
        ))}
      </ol>
      <p className="trilha__proxima">
        {proxima ? <>Próxima etapa: <strong>{proxima.titulo}</strong></> : <strong>Preparo completo. Tudo pronto!</strong>}
      </p>
    </>
  );
}

export default function Inicio() {
  const { usuario } = useSessao();
  const { dados: r, erro, carregando, recarregar } = useDados(() => api('/paciente/resumo'));

  const marca = (
    <span className="barra__marca"><Logo tamanho={30} claro /> Cirurgia Conectada</span>
  );

  return (
    <Tela titulo="Início" marca={marca} aviso={r?.lembretesNaoLidos > 0}>
      <section className="trilha" aria-labelledby="saudacao">
        <h2 id="saudacao" className="trilha__saudacao">{saudacao()}, {primeiroNome(usuario.nome)}!</h2>
        <p className="trilha__apoio">Como está o seu preparo hoje?</p>
        {r?.cirurgia && (
          <>
            <Contagem cirurgia={r.cirurgia} />
            {r.checklist?.total > 0 && <Trilha checklist={r.checklist} />}
            <p className="trilha__rodape">
              <span>{r.cirurgia.procedimento}</span>
              {r.checklist && <span><strong>{r.checklist.concluidos} de {r.checklist.total}</strong> etapas prontas</span>}
            </p>
          </>
        )}
        {r && !r.cirurgia && (
          <p className="trilha__apoio" style={{ marginTop: 18 }}>
            Sua equipe ainda não cadastrou a cirurgia. Quando isso acontecer, as orientações e o checklist aparecem aqui.
          </p>
        )}
      </section>

      {carregando && !r && <div className="mt"><Carregando linhas={4} altura={76} /></div>}
      {erro && <div className="mt"><ErroCarga erro={erro} tentar={recarregar} /></div>}

      {r && (
        <nav className="menu" aria-label="Áreas do paciente">
          <ItemMenu
            para="/paciente/orientacoes" cor="roxo" icone="documento" titulo="Orientações"
            detalhe={r.orientacoesTotal === 0 ? 'Nenhuma orientação ainda' : r.orientacoesPendentes ? `${r.orientacoesPendentes} para confirmar` : 'Todas confirmadas'}
            contador={r.orientacoesPendentes}
          />
          <ItemMenu
            para="/paciente/checklist" cor="verde" icone="checklist" titulo="Checklist"
            detalhe={r.checklist ? `${r.checklist.concluidos} de ${r.checklist.total} etapas` : 'Disponível após o cadastro da cirurgia'}
          />
          <ItemMenu
            para="/paciente/sintomas" cor="ambar" icone="mais" titulo="Registrar sintomas"
            detalhe={r.avaliacoesNovas ? `${r.avaliacoesNovas === 1 ? 'Nova resposta' : `${r.avaliacoesNovas} novas respostas`} da equipe` : 'Conte para a equipe como você está'}
            contador={r.avaliacoesNovas}
          />
          <ItemMenu
            para="/paciente/lembretes" cor="escuro" icone="sino" titulo="Lembretes"
            detalhe={r.proximoLembrete ? `${r.proximoLembrete.titulo}: ${quando(r.proximoLembrete.dataHora)}` : 'Nenhum lembrete próximo'}
            contador={r.lembretesNaoLidos}
          />
        </nav>
      )}
    </Tela>
  );
}

function ItemMenu({ para, cor, icone, titulo, detalhe, contador }) {
  return (
    <Link to={para} className={`menu__item menu__item--${cor}`}>
      <span className="menu__icone"><Icone nome={icone} tamanho={26} /></span>
      <span className="menu__texto">
        {titulo}
        <small>{detalhe}</small>
      </span>
      {contador > 0 && <span className="menu__contador" aria-label={`${contador} novidades`}>{contador}</span>}
      <Icone nome="seta" />
    </Link>
  );
}
