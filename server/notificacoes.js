// Serviço de notificação (API10). Nesta versão o canal é a notificação dentro do aplicativo:
// cada envio vira um lembrete na lista do usuário. Outros canais (e-mail, SMS, push)
// podem ser plugados em `canais` sem alterar quem chama `notificar`.
const canais = {
  app: async (store, msg) => store.insert('lembretes', { ...msg, canal: 'app', lido: false, criadoEm: new Date().toISOString() }),
};

export async function notificar(store, { usuarioId, titulo, mensagem = '', tipo = 'geral', dataHora, referencia = null }, canal = 'app') {
  return canais[canal](store, { usuarioId, titulo, mensagem, tipo, dataHora: dataHora ?? new Date().toISOString(), referencia });
}
