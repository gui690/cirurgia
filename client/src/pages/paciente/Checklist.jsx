import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import Icone from '../../components/Icone.jsx';
import { Aviso, Carregando, ErroCarga, Progresso, Tela, Vazio, useDados, useToast } from '../../components/ui.jsx';

export default function Checklist() {
  const toast = useToast();
  const { dados, erro, carregando, recarregar, setDados } = useDados(() => api('/paciente/checklist'));
  const [salvando, setSalvando] = useState(null);

  async function alternar(item) {
    if (item.automatico || salvando) return;
    setSalvando(item.id);
    try {
      const r = await api(`/paciente/checklist/${item.id}`, { metodo: 'PATCH', corpo: { concluido: !item.concluido } });
      setDados((d) => ({ ...d, ...r }));
      if (!item.concluido) toast(r.concluidos === r.total ? 'Preparo completo! Todas as etapas estão OK.' : `Etapa concluída: ${item.titulo}`);
    } catch (e) {
      toast(e.message, 'erro');
    } finally {
      setSalvando(null);
    }
  }

  return (
    <Tela titulo="Checklist" voltar="/paciente">
      {carregando && !dados && <Carregando linhas={5} altura={64} />}
      {erro && <ErroCarga erro={erro} tentar={recarregar} />}
      {dados && !dados.cirurgia && (
        <Vazio icone="checklist" titulo="Seu checklist ainda não está pronto">
          Ele é criado junto com o cadastro da cirurgia pela sua equipe.
        </Vazio>
      )}
      {dados?.cirurgia && (
        <>
          <Progresso atual={dados.concluidos} total={dados.total} />
          <p className="apoio" style={{ marginTop: 10 }}>
            {dados.concluidos === dados.total
              ? 'Tudo pronto para a cirurgia.'
              : `Falta${dados.total - dados.concluidos > 1 ? 'm' : ''} ${dados.total - dados.concluidos} etapa${dados.total - dados.concluidos > 1 ? 's' : ''}. Toque para marcar o que você já fez.`}
          </p>
          <ul className="lista mt">
            {dados.itens.map((it) => (
              <li key={it.id}>
                <button
                  className={`cartao item-check ${it.concluido ? 'item-check--ok' : 'item-check--falta'}`}
                  role="checkbox"
                  aria-checked={it.concluido}
                  onClick={() => alternar(it)}
                  disabled={it.automatico}
                  aria-busy={salvando === it.id || undefined}
                >
                  <span className="caixa" aria-hidden="true">{it.concluido && <Icone nome="check" tamanho={18} />}</span>
                  <span className="item-check__texto">
                    <span className="item-check__titulo">{it.titulo}</span>
                    {it.automatico && <small>Fica OK quando todas as orientações forem confirmadas</small>}
                  </span>
                  <span className="item-check__estado">{it.concluido ? 'OK' : 'Falta'}</span>
                </button>
              </li>
            ))}
          </ul>
          {dados.itens.some((i) => i.automatico && !i.concluido) && (
            <div className="mt">
              <Aviso tom="info">
                Ainda há orientações para confirmar. <Link to="/paciente/orientacoes">Abrir orientações</Link>
              </Aviso>
            </div>
          )}
        </>
      )}
    </Tela>
  );
}
