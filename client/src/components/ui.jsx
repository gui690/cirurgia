import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icone from './Icone.jsx';
import { iniciais } from '../formato.js';

/* ---------- Estrutura de tela: barra superior + conteúdo ---------- */
export function Tela({ titulo, voltar, perfil = true, larga = false, acao, children, aviso, marca, semPadding }) {
  const navegar = useNavigate();
  useEffect(() => {
    document.title = titulo ? `${titulo} · Cirurgia Conectada` : 'Cirurgia Conectada';
  }, [titulo]);
  return (
    <div className={`tela${larga ? ' tela--larga' : ''}`}>
      <a className="pular" href="#principal">Pular para o conteúdo</a>
      <header className="barra">
        <div className="barra__conteudo">
          {voltar && (
            <button className="barra__botao" onClick={() => (typeof voltar === 'string' ? navegar(voltar) : navegar(-1))} aria-label="Voltar">
              <Icone nome="voltar" />
            </button>
          )}
          {marca ?? <h1>{titulo}</h1>}
          {perfil && (
            <Link className="barra__botao" to="/perfil" aria-label={aviso ? 'Perfil e conta (há novidades)' : 'Perfil e conta'}>
              <Icone nome="perfil" tamanho={26} />
              {aviso && <span className="ponto-aviso" />}
            </Link>
          )}
        </div>
      </header>
      <main id="principal" className={`conteudo${acao ? ' conteudo--com-acao' : ''}`} style={semPadding ? { paddingTop: 0 } : undefined} tabIndex={-1}>
        {children}
      </main>
      {acao && (
        <div className="acao-fixa">
          <div className="acao-fixa__interno">{acao}</div>
        </div>
      )}
    </div>
  );
}

/* ---------- Botões ---------- */
export function Botao({ variante = 'primario', carregando, children, icone, className = '', ...props }) {
  return (
    <button
      className={`botao botao--${variante} ${className}`}
      disabled={carregando || props.disabled}
      aria-busy={carregando || undefined}
      {...props}
    >
      {carregando ? <span className="giro" aria-hidden="true" /> : icone && <Icone nome={icone} />}
      <span>{children}</span>
    </button>
  );
}

/* ---------- Campos ---------- */
export function Campo({ rotulo, erro, ajuda, children, id: idExterno, contador }) {
  const gerado = useId();
  const id = idExterno ?? gerado;
  const idErro = `${id}-erro`;
  const idAjuda = `${id}-ajuda`;
  const filho = typeof children === 'function'
    ? children({ id, 'aria-invalid': !!erro || undefined, 'aria-describedby': [erro && idErro, ajuda && idAjuda].filter(Boolean).join(' ') || undefined })
    : children;
  return (
    <div className={`campo${erro ? ' campo--erro' : ''}`}>
      <label className="campo__rotulo" htmlFor={id}>{rotulo}</label>
      {ajuda && <span className="campo__ajuda" id={idAjuda}>{ajuda}</span>}
      {filho}
      {contador}
      {erro && (
        <span className="campo__erro" id={idErro} role="alert">
          <Icone nome="erro" tamanho={18} /> {erro}
        </span>
      )}
    </div>
  );
}

export function CampoSenha({ valor, aoMudar, erro, rotulo = 'Senha', autoComplete = 'current-password', ajuda }) {
  const [ver, setVer] = useState(false);
  return (
    <Campo rotulo={rotulo} erro={erro} ajuda={ajuda}>
      {(p) => (
        <div className="senha">
          <input {...p} className="entrada" type={ver ? 'text' : 'password'} value={valor} onChange={(e) => aoMudar(e.target.value)} autoComplete={autoComplete} />
          <button type="button" className="botao botao--texto" onClick={() => setVer((v) => !v)} aria-pressed={ver}>
            {ver ? 'Ocultar' : 'Mostrar'}
          </button>
        </div>
      )}
    </Campo>
  );
}

/* ---------- Selo de status: texto + cor, nunca só cor ---------- */
export function Selo({ tom = 'azul', icone, children }) {
  return (
    <span className={`selo selo--${tom}`}>
      {icone && <Icone nome={icone} tamanho={15} />}
      {children}
    </span>
  );
}

export function Progresso({ atual, total, rotulo = 'Progresso', compacto }) {
  const pct = total ? Math.round((atual / total) * 100) : 0;
  if (compacto) {
    return (
      <div className="mini-progresso">
        <div className="progresso__trilho" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`Checklist ${pct}%`}>
          <div className="progresso__barra" style={{ width: `${pct}%` }} />
        </div>
        <span>{pct}%</span>
      </div>
    );
  }
  return (
    <div className="progresso">
      <div className="progresso__rotulo">
        <span>{rotulo}: {atual} de {total} etapas</span>
        <span aria-hidden="true">{pct}%</span>
      </div>
      <div className="progresso__trilho" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={atual} aria-valuetext={`${atual} de ${total} etapas concluídas`}>
        <div className="progresso__barra" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Aviso({ tom = 'info', icone, titulo, children, papel }) {
  const padrao = { ambar: 'alerta', erro: 'erro', sucesso: 'check', info: 'info' };
  return (
    <div className={`aviso aviso--${tom}`} role={papel}>
      <Icone nome={icone ?? padrao[tom]} />
      <div>
        {titulo && <strong>{titulo}</strong>}
        {children}
      </div>
    </div>
  );
}

export function AvisoEmergencia() {
  return (
    <Aviso tom="ambar" titulo="Em caso de emergência, procure atendimento imediato.">
      Ligue <a href="tel:192">192 (SAMU)</a> ou vá ao pronto-socorro mais próximo. O registro de sintomas não substitui atendimento urgente.
    </Aviso>
  );
}

export function Vazio({ icone = 'info', titulo, children, acao }) {
  return (
    <div className="vazio">
      <div className="vazio__icone"><Icone nome={icone} tamanho={30} /></div>
      <h2>{titulo}</h2>
      {children && <p className="apoio">{children}</p>}
      {acao}
    </div>
  );
}

export function Carregando({ linhas = 3, altura = 84 }) {
  return (
    <div className="pilha" aria-busy="true" aria-label="Carregando">
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="esqueleto" style={{ height: altura }} />
      ))}
    </div>
  );
}

export function ErroCarga({ erro, tentar }) {
  return (
    <Aviso tom="erro" titulo="Não foi possível carregar." papel="alert">
      <p>{erro?.message}</p>
      {tentar && <button className="botao botao--texto" style={{ paddingLeft: 0 }} onClick={tentar}>Tentar de novo</button>}
    </Aviso>
  );
}

export function Avatar({ nome }) {
  return <span className="avatar" aria-hidden="true">{iniciais(nome)}</span>;
}

/* ---------- Carregamento de dados ---------- */
export function useDados(carregar, deps = []) {
  const [estado, setEstado] = useState({ dados: null, erro: null, carregando: true });
  const ref = useRef(carregar);
  ref.current = carregar;
  const recarregar = useCallback(async (silencioso = false) => {
    if (!silencioso) setEstado((e) => ({ ...e, carregando: true, erro: null }));
    try {
      const dados = await ref.current();
      setEstado({ dados, erro: null, carregando: false });
    } catch (erro) {
      setEstado((e) => ({ ...e, erro, carregando: false }));
    }
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { recarregar(); }, deps);
  return { ...estado, recarregar, setDados: (fn) => setEstado((e) => ({ ...e, dados: typeof fn === 'function' ? fn(e.dados) : fn })) };
}

/* ---------- Toasts (feedback) ---------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [itens, setItens] = useState([]);
  const mostrar = useCallback((texto, tipo = 'sucesso') => {
    const id = Math.random();
    setItens((l) => [...l, { id, texto, tipo }]);
    setTimeout(() => setItens((l) => l.filter((t) => t.id !== id)), 4000);
  }, []);
  return (
    <ToastCtx.Provider value={mostrar}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {itens.map((t) => (
          <div key={t.id} className={`toast toast--${t.tipo}`}>
            <Icone nome={t.tipo === 'erro' ? 'erro' : 'check'} />
            {t.texto}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
