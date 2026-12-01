import './env.js';
import os from 'node:os';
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
const servidor = app.listen(porta, () => {
  console.log(`\nElo rodando em http://localhost:${porta}`);
  // Endereços na rede local, para abrir no celular conectado ao mesmo Wi-Fi.
  const ips = Object.values(os.networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);
  for (const ip of ips) console.log(`No celular (mesmo Wi-Fi): http://${ip}:${porta}`);
  console.log('');
});

for (const sinal of ['SIGINT', 'SIGTERM']) {
  process.on(sinal, () => servidor.close(async () => (await store.fechar(), process.exit(0))));
}
