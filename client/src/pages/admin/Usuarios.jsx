import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import { NOME_PERFIL } from '../../formato.js';
import Icone from '../../components/Icone.jsx';
import { Avatar, Botao, Carregando, ErroCarga, Selo, Tela, Vazio, useDados } from '../../components/ui.jsx';

export const TOM_PERFIL = { paciente: 'verde', profissional: 'roxo', administrador: 'ambar' };

export default function Usuarios() {
  const navegar = useNavigate();
  const [busca, setBusca] = useState('');
  const [termo, setTermo] = useState('');
  const [perfil, setPerfil] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setTermo(busca), 250);
    return () => clearTimeout(t);
  }, [busca]);
  const { dados, erro, carregando, recarregar } = useDados(
    () => api(`/admin/usuarios?busca=${encodeURIComponent(termo)}&perfil=${perfil}`),
    [termo, perfil]
  );

  return (
    <Tela
      titulo="Usuários"
      acao={<Botao icone="mais" onClick={() => navegar('/admin/usuarios/novo')}>Novo usuário</Botao>}
    >
      <div className="filtros" role="search" style={{ marginTop: 0 }}>
        <label className="busca">
          <span className="sr-only">Buscar usuário por nome ou e-mail</span>
          <Icone nome="busca" />
          <input className="entrada" type="search" placeholder="Buscar usuário" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </label>
      </div>
      <div className="abas" role="tablist" aria-label="Filtrar por perfil" style={{ marginTop: 0 }}>
        {[['', 'Todos'], ['paciente', 'Pacientes'], ['profissional', 'Profissionais'], ['administrador', 'Admin.']].map(([v, r]) => (
          <button key={v} role="tab" aria-selected={perfil === v} onClick={() => setPerfil(v)}>{r}</button>
        ))}
      </div>

      {carregando && !dados && <Carregando linhas={4} altura={76} />}
      {erro && <ErroCarga erro={erro} tentar={recarregar} />}
      {dados?.length === 0 && (
        <Vazio icone="usuarios" titulo="Nenhum usuário encontrado">Confira a busca ou cadastre um novo usuário.</Vazio>
      )}
      <ul className="lista">
        {dados?.map((u) => (
          <li key={u.id} className={`cartao usuario-linha${u.ativo === false ? ' usuario-linha--inativo' : ''}`}>
            <div className="pessoa">
              <Avatar nome={u.nome} />
              <div>
                <h3>{u.nome}</h3>
                <p className="meta" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{u.email}</p>
                <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                  <Selo tom={TOM_PERFIL[u.perfil]}>{NOME_PERFIL[u.perfil]}</Selo>
                  {u.ativo === false && <Selo tom="cinza">Desativado</Selo>}
                </div>
              </div>
            </div>
            <Link to={`/admin/usuarios/${u.id}`} className="botao botao--texto" aria-label={`Editar ${u.nome}`}>
              <Icone nome="lapis" tamanho={18} /> Editar
            </Link>
          </li>
        ))}
      </ul>
    </Tela>
  );
}
