import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { haQuanto, NOME_INTENSIDADE } from '../../formato.js';
import Icone from '../../components/Icone.jsx';
import { Avatar, Carregando, ErroCarga, Selo, Tela, Vazio, useDados } from '../../components/ui.jsx';
import { TOM_INTENSIDADE } from '../paciente/Sintomas.jsx';

export default function ListaSintomas() {
  const [aba, setAba] = useState('novo');
  const { dados, erro, carregando, recarregar } = useDados(() => api(`/profissional/sintomas?status=${aba}`), [aba]);

  return (
    <Tela titulo="Avaliar sintomas" voltar="/profissional" larga>
      <div className="abas" role="tablist" aria-label="Filtrar sintomas">
        <button role="tab" aria-selected={aba === 'novo'} onClick={() => setAba('novo')}>A avaliar</button>
        <button role="tab" aria-selected={aba === 'avaliado'} onClick={() => setAba('avaliado')}>Avaliados</button>
      </div>
      {aba === 'novo' && <p className="apoio" style={{ marginBottom: 14 }}>Os mais intensos aparecem primeiro.</p>}
      {carregando && <Carregando linhas={3} altura={120} />}
      {erro && <ErroCarga erro={erro} tentar={recarregar} />}
      {!carregando && dados?.length === 0 && (
        <Vazio icone="check" titulo={aba === 'novo' ? 'Nenhum sintoma esperando avaliação' : 'Nenhum sintoma avaliado ainda'}>
          {aba === 'novo' && 'Quando um paciente registrar um sintoma, ele aparece aqui.'}
        </Vazio>
      )}
      {!carregando && (
        <ul className="grade-pacientes">
          {dados?.map((s) => (
            <li key={s.id}>
              <Link to={`/profissional/sintomas/${s.id}`} className={`cartao cartao-acao paciente-cartao${s.intensidade === 'intensa' && s.status === 'novo' ? ' paciente-cartao--alerta' : ''}`}>
                <div className="paciente-cartao__topo">
                  <div className="pessoa">
                    <Avatar nome={s.paciente?.nome} />
                    <div>
                      <h3>{s.paciente?.nome}</h3>
                      <p className="paciente-cartao__info">Registrado {haQuanto(s.registradoEm)}</p>
                    </div>
                  </div>
                  <Icone nome="seta" />
                </div>
                <div><Selo tom={TOM_INTENSIDADE[s.intensidade]}>Intensidade: {NOME_INTENSIDADE[s.intensidade]}</Selo></div>
                <p>{s.descricao.length > 120 ? `${s.descricao.slice(0, 120)}…` : s.descricao}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Tela>
  );
}
