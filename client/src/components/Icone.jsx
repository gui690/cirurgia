// Ícones consistentes (traço 2px, cantos arredondados), sempre acompanhados de rótulo.
const P = {
  voltar: <path d="M19 12H5m6-7-7 7 7 7" />,
  perfil: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
  documento: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>,
  checklist: <><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="m8 12 3 3 5-6" /></>,
  mais: <><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>,
  sino: <><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  alerta: <><path d="M12 3 2 20h20z" /><path d="M12 10v4M12 17.2v.3" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.3" /></>,
  erro: <><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.2v.3" /></>,
  relogio: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  calendario: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  busca: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  sair: <><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 17l-5-5 5-5M5 12h11" /></>,
  usuarios: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.8 3 2.6 3.5 5.2" /></>,
  estetoscopio: <><path d="M6 3v6a5 5 0 0 0 10 0V3" /><path d="M11 14v1.5a4.5 4.5 0 0 0 9 0V13" /><circle cx="20" cy="11" r="2" /></>,
  lixeira: <><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></>,
  lapis: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>,
  seta: <path d="m9 5 7 7-7 7" />,
  coracao: <path d="M12 20s-7.5-4.5-7.5-10A4.5 4.5 0 0 1 12 7.3 4.5 4.5 0 0 1 19.5 10C19.5 15.5 12 20 12 20z" />,
  olho: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></>,
  escudo: <><path d="M12 3 4.5 6v6c0 4.5 3.2 8 7.5 9 4.3-1 7.5-4.5 7.5-9V6z" /><path d="m9 12 2 2 4-4" /></>,
};

export default function Icone({ nome, tamanho = 22, className, titulo }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={titulo ? undefined : true}
      role={titulo ? 'img' : undefined}
      aria-label={titulo}
    >
      {P[nome]}
    </svg>
  );
}

// Logotipo: cruz da saúde com dois pontos conectados (paciente e equipe).
export function Logo({ tamanho = 72, claro = false }) {
  const id = `logo-${tamanho}`;
  if (claro) {
    // versão para fundos roxos: círculo branco com a cruz em roxo
    return (
      <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="#fff" />
        <path d="M27 15h10v12h12v10H37v12H27V37H15V27h12z" fill="#6D3FD0" />
        <circle cx="41" cy="9.5" r="3.5" fill="#2E9E6B" />
        <circle cx="54.5" cy="23" r="3.5" fill="#2E9E6B" />
      </svg>
    );
  }
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8A5CF0" />
          <stop offset="1" stopColor="#3E1F86" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill={`url(#${id})`} />
      <path d="M27 15h10v12h12v10H37v12H27V37H15V27h12z" fill="#fff" />
      <path d="M43 10a24 24 0 0 1 11 11" stroke="#7FE0B1" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="41" cy="9.5" r="3.5" fill="#7FE0B1" />
      <circle cx="54.5" cy="23" r="3.5" fill="#7FE0B1" />
    </svg>
  );
}
