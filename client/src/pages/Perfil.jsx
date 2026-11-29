import { useSessao, INICIO_POR_PERFIL } from '../sessao.jsx';
import { NOME_PERFIL } from '../formato.js';
import { Avatar, Botao, Selo, Tela, Aviso } from '../components/ui.jsx';

export default function Perfil() {
  const { usuario, sair } = useSessao();
  return (
    <Tela titulo="Perfil" voltar={INICIO_POR_PERFIL[usuario.perfil]} perfil={false}>
      <div className="perfil-cabecalho">
        <Avatar nome={usuario.nome} />
        <h2 className="titulo-tela" style={{ fontSize: 24 }}>{usuario.nome}</h2>
        <Selo tom={usuario.perfil === 'paciente' ? 'verde' : usuario.perfil === 'profissional' ? 'azul' : 'ambar'}>{NOME_PERFIL[usuario.perfil]}</Selo>
      </div>
      <div className="cartao">
        <dl className="dados">
          <dt>E-mail</dt>
          <dd>{usuario.email}</dd>
          {usuario.telefone && (<><dt>Telefone</dt><dd>{usuario.telefone}</dd></>)}
        </dl>
      </div>
      <div className="mt">
        <Aviso tom="info" icone="escudo" titulo="Seus dados de saúde são protegidos.">
          Só você e a equipe responsável pela sua cirurgia têm acesso às suas informações. Para corrigir seus dados, fale com o hospital.
        </Aviso>
      </div>
      <div className="mt">
        <Botao variante="perigo" icone="sair" onClick={() => sair()}>Sair da conta</Botao>
      </div>
    </Tela>
  );
}
