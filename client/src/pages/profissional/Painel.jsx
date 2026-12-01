import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import { useSessao } from '../../sessao.jsx';
import { dataCurta, diasAte, primeiroNome } from '../../formato.js';
import Icone, { Logo } from '../../components/Icone.jsx';
import { Aviso, Avatar, Botao, Carregando, ErroCarga, Progresso, Selo, Tela, Vazio, useDados } from '../../components/ui.jsx';

export function SeloSintomas({ n, intenso }) {
  if (intenso) return <Selo tom="vermelho" icone="alerta">{n === 1 ? '1 sintoma novo' : `${n} sintomas novos`}, intenso</Selo>;
  if (n > 0) return <Selo tom="ambar" icone="alerta">{n === 1 ? '1 sintoma novo' : `${n} sintomas novos`}</Selo>;
  return <Selo tom="verde" icone="check">Sem alertas</Selo>;
}

export function textoData(cirurgia) {
  if (!cirurgia) return 'Sem cirurgia cadastrada';
  const d = diasAte(cirurgia.data);
  const quando = d === 0 ? 'hoje' : d === 1 ? 'amanhã' : d > 1 ? `em ${d} dias` : `há ${-d} dias`;
  return `Cirurgia ${quando} · ${dataCurta(cirurgia.data)}, ${cirurgia.horario}`;
}

export default function Painel() {
  const { usuario } = useSessao();
  const navegar = useNavigate();
  const [busca, setBusca] = useState('');
  const [termo, setTermo] = useState('');
  const [ordem, setOrdem] = useState('alertas');
  useEffect(() => {
    const t = setTimeout(() => setTermo(busca), 250);
    return () => clearTimeout(t);
  }, [busca]);
  const { dados, erro, carregando, recarregar } = useDados(
    () => api(`/profissional/painel?busca=${encodeURIComponent(termo)}&ordem=${ordem}`),
    [termo, ordem]
  );

  const pacientes = dados?.pacientes ?? [];
  const intensos = pacientes.filter((p) => p.sintomaIntenso);
  const semana = pacientes.filter((p) => p.cirurgia && diasAte(p.cirurgia.data) >= 0 && diasAte(p.cirurgia.data) <= 7).length;

  return (
    <Tela titulo="Painel" larga marca={<span className="barra__marca"><Logo tamanho={30} claro /> Painel</span>}>
      <div className="painel-topo">
        <div>
          <h2 className="titulo-tela">Olá, {primeiroNome(usuario.nome)}</h2>
          <p className="subtitulo">Pacientes em acompanhamento</p>
        </div>
        <div className="painel-acoes">
          <Botao icone="calendario" onClick={() => navegar('/profissional/cirurgias/nova')}>Cadastrar cirurgia</Botao>
          <Botao variante="confirmar" icone="estetoscopio" onClick={() => navegar('/profissional/sintomas')}>
            Avaliar sintomas{dados?.sintomasNovos ? ` (${dados.sintomasNovos})` : ''}
          </Botao>
        </div>
      </div>

      {dados && (
        <div className="resumo-numeros">
          <div className="cartao numero"><strong>{pacientes.length}</strong><span>pacientes</span></div>
          <div className={`cartao numero${dados.sintomasNovos ? ' numero--alerta' : ''}`}><strong>{dados.sintomasNovos}</strong><span>sintomas a avaliar</span></div>
          <div className="cartao numero"><strong>{semana}</strong><span>cirurgias em 7 dias</span></div>
        </div>
      )}

      {intensos.length > 0 && (
        <div className="mt">
          <Aviso tom="erro" titulo={`Sintoma intenso relatado por ${intensos.map((p) => p.paciente.nome).join(', ')}.`} papel="alert">
            <Link to="/profissional/sintomas">Avaliar agora</Link>
          </Aviso>
        </div>
      )}

      <div className="filtros" role="search">
        <label className="busca">
          <span className="sr-only">Buscar paciente pelo nome</span>
          <Icone nome="busca" />
          <input className="entrada" type="search" placeholder="Buscar paciente" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </label>
        <label className="sr-only" htmlFor="ordem">Ordenar por</label>
        <select id="ordem" className="entrada" value={ordem} onChange={(e) => setOrdem(e.target.value)}>
          <option value="alertas">Ordenar: alertas primeiro</option>
          <option value="data">Ordenar: data da cirurgia</option>
          <option value="progresso">Ordenar: menor progresso</option>
          <option value="nome">Ordenar: nome</option>
        </select>
      </div>

      {carregando && !dados && <Carregando linhas={3} altura={130} />}
      {erro && <ErroCarga erro={erro} tentar={recarregar} />}
      {dados && pacientes.length === 0 && (
        <Vazio icone="usuarios" titulo={termo ? 'Nenhum paciente encontrado' : 'Nenhum paciente em acompanhamento'}>
          {termo ? 'Confira a grafia do nome ou limpe a busca.' : 'Cadastre uma cirurgia para começar a acompanhar um paciente.'}
        </Vazio>
      )}
      <ul className="grade-pacientes">
        {pacientes.map((p) => (
          <li key={p.paciente.id}>
            <Link to={`/profissional/pacientes/${p.paciente.id}`} className={`cartao cartao-acao paciente-cartao${p.sintomaIntenso ? ' paciente-cartao--alerta' : ''}`}>
              <div className="paciente-cartao__topo">
                <div className="pessoa">
                  <Avatar nome={p.paciente.nome} />
                  <div>
                    <h3>{p.paciente.nome}</h3>
                    <p className="paciente-cartao__info">{p.cirurgia?.procedimento ?? 'Sem cirurgia'}</p>
                  </div>
                </div>
                <Icone nome="seta" />
              </div>
              <p className="paciente-cartao__info">{textoData(p.cirurgia)}</p>
              {p.checklistPercentual !== null && (
                <div>
                  <span className="paciente-cartao__info">Checklist</span>
                  <Progresso compacto atual={p.checklistPercentual} total={100} />
                </div>
              )}
              <div><SeloSintomas n={p.sintomasNovos} intenso={p.sintomaIntenso} /></div>
            </Link>
          </li>
        ))}
      </ul>
    </Tela>
  );
}
