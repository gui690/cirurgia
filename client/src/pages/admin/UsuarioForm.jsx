import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { useSessao } from '../../sessao.jsx';
import Icone from '../../components/Icone.jsx';
import { Aviso, Botao, Campo, CampoSenha, Carregando, ErroCarga, Selo, Tela, useToast } from '../../components/ui.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PERFIS = [
  { valor: 'paciente', rotulo: 'Paciente', icone: 'coracao' },
  { valor: 'profissional', rotulo: 'Profissional', icone: 'estetoscopio' },
  { valor: 'administrador', rotulo: 'Administrador', icone: 'escudo' },
];

export default function UsuarioForm() {
  const { id } = useParams();
  const editando = !!id;
  const { usuario: eu } = useSessao();
  const navegar = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ nome: '', email: '', telefone: '', perfil: 'paciente', senha: '' });
  const [ativo, setAtivo] = useState(true);
  const [estado, setEstado] = useState({ carregando: editando, erro: null });
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [alternando, setAlternando] = useState(false);

  useEffect(() => {
    if (!editando) return;
    api(`/admin/usuarios/${id}`)
      .then((u) => {
        setForm({ nome: u.nome, email: u.email, telefone: u.telefone ?? '', perfil: u.perfil, senha: '' });
        setAtivo(u.ativo !== false);
        setEstado({ carregando: false, erro: null });
      })
      .catch((erro) => setEstado({ carregando: false, erro }));
  }, [id, editando]);

  const mudar = (campo) => (e) => {
    const v = typeof e === 'string' ? e : e.target.value;
    setForm((f) => ({ ...f, [campo]: v }));
    if (erros[campo]) setErros((x) => ({ ...x, [campo]: null }));
  };

  async function salvar(e) {
    e.preventDefault();
    if (salvando) return;
    const novos = {
      nome: !form.nome.trim() ? 'Informe o nome.' : null,
      email: !form.email.trim() ? 'Informe o e-mail.' : !EMAIL_RE.test(form.email.trim()) ? 'E-mail em formato inválido.' : null,
      senha: !editando && !form.senha ? 'Defina uma senha inicial.' : form.senha && form.senha.length < 8 ? 'A senha precisa ter ao menos 8 caracteres.' : null,
    };
    setErros(novos);
    if (Object.values(novos).some(Boolean)) {
      setTimeout(() => document.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }
    setSalvando(true);
    try {
      await api(editando ? `/admin/usuarios/${id}` : '/admin/usuarios', { metodo: editando ? 'PUT' : 'POST', corpo: form });
      toast(editando ? 'Alterações salvas.' : 'Usuário criado.');
      navegar('/admin/usuarios', { replace: true });
    } catch (err) {
      if (err.campos && Object.keys(err.campos).length) setErros(err.campos);
      else toast(err.message, 'erro');
      setSalvando(false);
    }
  }

  async function alternarAtivo() {
    setAlternando(true);
    try {
      const u = await api(`/admin/usuarios/${id}/ativo`, { metodo: 'PATCH', corpo: { ativo: !ativo } });
      setAtivo(u.ativo);
      toast(u.ativo ? 'Conta reativada.' : 'Conta desativada. O acesso foi bloqueado.');
    } catch (err) {
      toast(err.message, 'erro');
    } finally {
      setAlternando(false);
    }
  }

  return (
    <Tela titulo={editando ? 'Editar usuário' : 'Novo usuário'} voltar="/admin/usuarios">
      {estado.carregando && <Carregando linhas={4} altura={60} />}
      {estado.erro && <ErroCarga erro={estado.erro} />}
      {!estado.carregando && !estado.erro && (
        <form onSubmit={salvar} noValidate>
          {editando && !ativo && (
            <div style={{ marginBottom: 18 }}><Aviso tom="ambar" titulo="Conta desativada.">Esta pessoa não consegue entrar no aplicativo.</Aviso></div>
          )}
          <Campo rotulo="Nome completo" erro={erros.nome}>
            {(p) => <input {...p} className="entrada" autoComplete="off" value={form.nome} onChange={mudar('nome')} />}
          </Campo>
          <Campo rotulo="E-mail" erro={erros.email} ajuda="Usado para entrar no aplicativo.">
            {(p) => <input {...p} className="entrada" type="email" inputMode="email" autoComplete="off" value={form.email} onChange={mudar('email')} />}
          </Campo>
          <Campo rotulo="Telefone (opcional)">
            {(p) => <input {...p} className="entrada" type="tel" inputMode="tel" placeholder="(00) 00000-0000" value={form.telefone} onChange={mudar('telefone')} />}
          </Campo>
          <fieldset className="perfis">
            <legend>Perfil</legend>
            {PERFIS.map((p) => (
              <label key={p.valor}>
                <input type="radio" name="perfil" value={p.valor} checked={form.perfil === p.valor} onChange={() => mudar('perfil')(p.valor)} disabled={editando && id === eu.id} />
                <span><Icone nome={p.icone} />{p.rotulo}</span>
              </label>
            ))}
          </fieldset>
          <CampoSenha
            rotulo={editando ? 'Nova senha (opcional)' : 'Senha inicial'}
            ajuda={editando ? 'Deixe em branco para manter a senha atual.' : 'Mínimo de 8 caracteres. Entregue à pessoa por um canal seguro.'}
            autoComplete="new-password"
            valor={form.senha}
            aoMudar={mudar('senha')}
            erro={erros.senha}
          />
          <Botao type="submit" variante="confirmar" carregando={salvando}>
            {salvando ? 'Salvando…' : editando ? 'Salvar alterações' : 'Criar usuário'}
          </Botao>

          {editando && id !== eu.id && (
            <div className="mt" style={{ borderTop: '1px solid var(--borda)', paddingTop: 20 }}>
              <p className="apoio" style={{ marginBottom: 12 }}>
                {ativo
                  ? 'Desativar bloqueia o acesso, mas mantém o histórico de saúde guardado, como exige a guarda de prontuário.'
                  : 'Reativar devolve o acesso com a mesma senha.'}{' '}
                Status atual: <Selo tom={ativo ? 'verde' : 'cinza'}>{ativo ? 'Ativa' : 'Desativada'}</Selo>
              </p>
              <Botao type="button" variante={ativo ? 'perigo' : 'secundario'} carregando={alternando} onClick={alternarAtivo}>
                {ativo ? 'Desativar conta' : 'Reativar conta'}
              </Botao>
            </div>
          )}
        </form>
      )}
    </Tela>
  );
}
