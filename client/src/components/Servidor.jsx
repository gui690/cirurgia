import { useState } from 'react';
import { gravarServidor, normalizarServidor, testarServidor } from '../api.js';
import { Aviso, Botao, Campo } from './ui.jsx';

// Só aparece no aplicativo Android: diz ao app em qual endereço está o servidor do Elo.
export default function ConfigServidor({ atual, aoSalvar, aoCancelar }) {
  const [texto, setTexto] = useState(atual ? atual.replace(/^http:\/\//, '') : '');
  const [erro, setErro] = useState('');
  const [testando, setTestando] = useState(false);

  async function salvar(e) {
    e.preventDefault();
    if (testando) return;
    const endereco = normalizarServidor(texto);
    if (!endereco) {
      setErro('Digite o endereço que aparece no terminal do computador.');
      return;
    }
    setErro('');
    setTestando(true);
    const ok = await testarServidor(endereco);
    setTestando(false);
    if (!ok) {
      setErro(`Nenhum servidor do Elo respondeu em ${endereco}. Confira se o "npm start" está rodando e se o celular está no mesmo Wi-Fi do computador.`);
      return;
    }
    gravarServidor(endereco);
    aoSalvar(endereco);
  }

  return (
    <form className="cartao" onSubmit={salvar} noValidate>
      <h2 style={{ fontSize: 20, marginBottom: 6 }}>Conectar ao servidor</h2>
      <p className="apoio" style={{ marginBottom: 16 }}>
        No computador, rode <strong>npm start</strong> e copie o endereço da linha
        "No celular (mesmo Wi-Fi)".
      </p>
      <Campo rotulo="Endereço do servidor" erro={erro} ajuda="Exemplo: 192.168.0.15:3001">
        {(p) => (
          <input
            {...p}
            className="entrada"
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="192.168.0.15:3001"
            value={texto}
            onChange={(e) => { setTexto(e.target.value); setErro(''); }}
          />
        )}
      </Campo>
      <Botao type="submit" carregando={testando}>{testando ? 'Testando conexão…' : 'Conectar'}</Botao>
      {aoCancelar && (
        <button type="button" className="botao botao--texto" style={{ width: '100%', marginTop: 8 }} onClick={aoCancelar}>
          Cancelar
        </button>
      )}
      <div style={{ marginTop: 16 }}>
        <Aviso tom="info">O endereço fica salvo. Você só precisa fazer isso de novo se o computador mudar de rede.</Aviso>
      </div>
    </form>
  );
}
