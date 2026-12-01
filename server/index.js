import './env.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { criarStore } from './store.js';
import { criarApp } from './app.js';
import { semear, SENHA_DEMO } from './seed.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const store = await criarStore();

if ((await store.count('usuarios')) === 0) {
  await semear(store);
  console.log(`[dados] Banco vazio: dados de demonstração criados (senha: ${SENHA_DEMO}).`);
}

const porta = Number(process.env.PORT) || 3001;
const app = criarApp(store, { pastaWeb: path.join(raiz, 'dist') });
const servidor = app.listen(porta, () => console.log(`Cirurgia Conectada rodando em http://localhost:${porta}`));

for (const sinal of ['SIGINT', 'SIGTERM']) {
  process.on(sinal, () => servidor.close(async () => (await store.fechar(), process.exit(0))));
}
