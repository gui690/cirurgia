import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSessao, INICIO_POR_PERFIL } from '../sessao.jsx';
import { Logo } from '../components/Icone.jsx';
import { Aviso, Botao, Campo, CampoSenha } from '../components/ui.jsx';
import ConfigServidor from '../components/Servidor.jsx';
import { ehApp, lerServidor } from '../api.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DEMO = [
  { nome: 'Maria Oliveira', papel: 'Paciente', email: 'maria@email.com' },
  { nome: 'Dra. Helena Costa', papel: 'Profissional', email: 'helena@cirurgiaconectada.com' },
  { nome: 'Rafael Mendes', papel: 'Administrador', email: 'admin@cirurgiaconectada.com' },
];

export default function Login() {
  const { entrar, expirou } = useSessao();
  const navegar = useNavigate();
  const local = useLocation();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [enviando, setEnviando] = useState(false);
  const refEmail = useRef(null);
  const [servidor, setServidor] = useState(lerServidor);
  const [trocandoServidor, setTrocandoServidor] = useState(false);
  const pedirServidor = ehApp && (!servidor || trocandoServidor);

  useEffect(() => { document.title = 'Entrar · Elo'; }, []);

  async function enviar(e) {
    e.preventDefault();
    if (enviando) return; // evita múltiplos envios
    const novos = {
      email: !email.trim() ? 'Informe o e-mail.' : !EMAIL_RE.test(email.trim()) ? 'Digite um e-mail válido, como nome@exemplo.com.' : null,
      senha: !senha ? 'Informe a senha.' : null,
    };
    setErros(novos);
    setErroGeral('');
    if (novos.email || novos.senha) {
      if (novos.email) refEmail.current?.focus();
      return;
    }
    setEnviando(true);
    try {
      const usuario = await entrar(email.trim(), senha);
      const destino = local.state?.de?.startsWith(INICIO_POR_PERFIL[usuario.perfil].split('/').slice(0, 2).join('/'))
        ? local.state.de
        : INICIO_POR_PERFIL[usuario.perfil];
      navegar(destino, { replace: true });
    } catch (err) {
      if (err.campos && Object.keys(err.campos).length) setErros(err.campos);
      else setErroGeral(err.message);
      setEnviando(false);
    }
  }

  return (
    <main className="login">
      <div className="login__caixa">
        <div className="login__marca">
          <Logo tamanho={76} />
          <h1>Elo</h1>
          <p>Seu preparo para a cirurgia, passo a passo</p>
        </div>

        {pedirServidor ? (
          <ConfigServidor
            atual={servidor}
            aoSalvar={(e) => { setServidor(e); setTrocandoServidor(false); setErroGeral(''); }}
            aoCancelar={servidor ? () => setTrocandoServidor(false) : null}
          />
        ) : (
        <>
        <form className="cartao" onSubmit={enviar} noValidate>
          {expirou && !erroGeral && (
            <div style={{ marginBottom: 18 }}>
              <Aviso tom="info">Sua sessão terminou por segurança. Entre novamente.</Aviso>
            </div>
          )}
          {erroGeral && (
            <div style={{ marginBottom: 18 }}>
              <Aviso tom="erro" papel="alert">{erroGeral}</Aviso>
            </div>
          )}
          <Campo rotulo="E-mail" erro={erros.email}>
            {(p) => (
              <input
                {...p}
                ref={refEmail}
                className="entrada"
                type="email"
                inputMode="email"
                autoComplete="username"
                placeholder="nome@exemplo.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (erros.email) setErros((x) => ({ ...x, email: null })); }}
              />
            )}
          </Campo>
          <CampoSenha valor={senha} aoMudar={(v) => { setSenha(v); if (erros.senha) setErros((x) => ({ ...x, senha: null })); }} erro={erros.senha} />
          <Botao type="submit" carregando={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</Botao>
        </form>

        <p className="login__rodape">
          Acesso para pacientes, profissionais e administradores.<br />
          Ainda não tem conta? Ela é criada pela equipe do hospital.
        </p>

        <details className="demo">
          <summary>Contas de demonstração</summary>
          <div className="demo__lista">
            {DEMO.map((d) => (
              <button key={d.email} type="button" className="demo__item" onClick={() => { setEmail(d.email); setSenha('cirurgia123'); setErros({}); setErroGeral(''); }}>
                <strong>{d.nome}</strong>
                <span>{d.papel}</span>
              </button>
            ))}
            <p className="apoio" style={{ textAlign: 'center' }}>Senha de todas as contas: cirurgia123</p>
          </div>
        </details>

        {ehApp && (
          <p className="login__rodape">
            Servidor: {servidor.replace(/^https?:\/\//, '')}{' '}
            <button type="button" className="botao botao--texto" style={{ minHeight: 36, padding: '4px 8px' }} onClick={() => setTrocandoServidor(true)}>Alterar</button>
          </p>
        )}
        </>
        )}
      </div>
    </main>
  );
}
