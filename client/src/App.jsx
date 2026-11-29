import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useSessao, INICIO_POR_PERFIL } from './sessao.jsx';
import Login from './pages/Login.jsx';
import Perfil from './pages/Perfil.jsx';
import InicioPaciente from './pages/paciente/Inicio.jsx';
import Orientacoes from './pages/paciente/Orientacoes.jsx';
import Checklist from './pages/paciente/Checklist.jsx';
import Sintomas from './pages/paciente/Sintomas.jsx';
import Lembretes from './pages/paciente/Lembretes.jsx';
import Painel from './pages/profissional/Painel.jsx';
import PacienteDetalhe from './pages/profissional/PacienteDetalhe.jsx';
import CadastrarCirurgia from './pages/profissional/CadastrarCirurgia.jsx';
import ListaSintomas from './pages/profissional/ListaSintomas.jsx';
import AvaliarSintoma from './pages/profissional/AvaliarSintoma.jsx';
import Usuarios from './pages/admin/Usuarios.jsx';
import UsuarioForm from './pages/admin/UsuarioForm.jsx';

function Protegida({ perfis, children }) {
  const { usuario } = useSessao();
  const local = useLocation();
  if (!usuario) return <Navigate to="/entrar" replace state={{ de: local.pathname }} />;
  if (perfis && !perfis.includes(usuario.perfil)) return <Navigate to={INICIO_POR_PERFIL[usuario.perfil]} replace />;
  return children;
}

function RolarAoTopo() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  const { usuario } = useSessao();
  const P = (perfil, el) => <Protegida perfis={[perfil]}>{el}</Protegida>;
  return (
    <>
      <RolarAoTopo />
      <Routes>
        <Route path="/entrar" element={usuario ? <Navigate to={INICIO_POR_PERFIL[usuario.perfil]} replace /> : <Login />} />
        <Route path="/perfil" element={<Protegida><Perfil /></Protegida>} />

        <Route path="/paciente" element={P('paciente', <InicioPaciente />)} />
        <Route path="/paciente/orientacoes" element={P('paciente', <Orientacoes />)} />
        <Route path="/paciente/checklist" element={P('paciente', <Checklist />)} />
        <Route path="/paciente/sintomas" element={P('paciente', <Sintomas />)} />
        <Route path="/paciente/lembretes" element={P('paciente', <Lembretes />)} />

        <Route path="/profissional" element={P('profissional', <Painel />)} />
        <Route path="/profissional/pacientes/:id" element={P('profissional', <PacienteDetalhe />)} />
        <Route path="/profissional/cirurgias/nova" element={P('profissional', <CadastrarCirurgia />)} />
        <Route path="/profissional/sintomas" element={P('profissional', <ListaSintomas />)} />
        <Route path="/profissional/sintomas/:id" element={P('profissional', <AvaliarSintoma />)} />

        <Route path="/admin/usuarios" element={P('administrador', <Usuarios />)} />
        <Route path="/admin/usuarios/novo" element={P('administrador', <UsuarioForm />)} />
        <Route path="/admin/usuarios/:id" element={P('administrador', <UsuarioForm />)} />

        <Route path="*" element={<Navigate to={usuario ? INICIO_POR_PERFIL[usuario.perfil] : '/entrar'} replace />} />
      </Routes>
    </>
  );
}
