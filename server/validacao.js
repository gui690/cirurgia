export class ErroHttp extends Error {
  constructor(status, mensagem, campos) {
    super(mensagem);
    this.status = status;
    this.campos = campos;
  }
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const DATA_RE = /^\d{4}-\d{2}-\d{2}$/;
export const HORA_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const texto = (v) => (typeof v === 'string' ? v.trim() : '');

// Lança 422 com os erros por campo, para a interface exibi-los próximo a cada campo.
export function validar(campos) {
  const erros = Object.fromEntries(Object.entries(campos).filter(([, msg]) => msg));
  if (Object.keys(erros).length) {
    throw new ErroHttp(422, 'Revise os campos destacados.', erros);
  }
}
