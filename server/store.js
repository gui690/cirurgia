// Camada de persistência (Entity).
// Usa MongoDB quando MONGODB_URI está definida; caso contrário, um armazenamento
// em arquivo JSON com a mesma interface, para rodar o projeto sem dependências externas.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const COLECOES = ['usuarios', 'cirurgias', 'orientacoes', 'checklist', 'sintomas', 'lembretes'];

const combina = (doc, filtro) =>
  Object.entries(filtro).every(([k, v]) =>
    v && typeof v === 'object' && '$in' in v ? v.$in.includes(doc[k]) : doc[k] === v
  );

const novoId = () => crypto.randomUUID();
const clone = (o) => (o == null ? o : structuredClone(o));

export class FileStore {
  constructor(arquivo = null) {
    this.arquivo = arquivo;
    this.dados = Object.fromEntries(COLECOES.map((c) => [c, []]));
    if (arquivo && fs.existsSync(arquivo)) {
      Object.assign(this.dados, JSON.parse(fs.readFileSync(arquivo, 'utf8')));
    }
  }
  salvar() {
    if (!this.arquivo) return;
    fs.mkdirSync(path.dirname(this.arquivo), { recursive: true });
    const tmp = `${this.arquivo}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.dados, null, 2));
    fs.renameSync(tmp, this.arquivo);
  }
  async find(col, filtro = {}) {
    return this.dados[col].filter((d) => combina(d, filtro)).map(clone);
  }
  async findOne(col, filtro = {}) {
    return clone(this.dados[col].find((d) => combina(d, filtro)) ?? null);
  }
  async count(col, filtro = {}) {
    return this.dados[col].filter((d) => combina(d, filtro)).length;
  }
  async insert(col, doc) {
    const novo = { id: novoId(), ...doc };
    this.dados[col].push(novo);
    this.salvar();
    return clone(novo);
  }
  async update(col, id, alteracoes) {
    const doc = this.dados[col].find((d) => d.id === id);
    if (!doc) return null;
    Object.assign(doc, alteracoes);
    this.salvar();
    return clone(doc);
  }
  async remove(col, filtro) {
    const antes = this.dados[col].length;
    this.dados[col] = this.dados[col].filter((d) => !combina(d, filtro));
    this.salvar();
    return antes - this.dados[col].length;
  }
  async limpar() {
    this.dados = Object.fromEntries(COLECOES.map((c) => [c, []]));
    this.salvar();
  }
  async fechar() {}
}

export class MongoStore {
  static async conectar(uri, nomeBanco = 'cirurgia_conectada') {
    const { MongoClient } = await import('mongodb');
    const cliente = new MongoClient(uri);
    await cliente.connect();
    const store = new MongoStore(cliente, cliente.db(nomeBanco));
    await Promise.all([
      store.db.collection('usuarios').createIndex({ email: 1 }, { unique: true }),
      ...COLECOES.map((c) => store.db.collection(c).createIndex({ id: 1 }, { unique: true })),
    ]);
    return store;
  }
  constructor(cliente, db) {
    this.cliente = cliente;
    this.db = db;
  }
  #col(c) {
    return this.db.collection(c);
  }
  async find(col, filtro = {}) {
    return this.#col(col).find(filtro, { projection: { _id: 0 } }).toArray();
  }
  async findOne(col, filtro = {}) {
    return this.#col(col).findOne(filtro, { projection: { _id: 0 } });
  }
  async count(col, filtro = {}) {
    return this.#col(col).countDocuments(filtro);
  }
  async insert(col, doc) {
    const novo = { id: novoId(), ...doc };
    await this.#col(col).insertOne({ ...novo });
    return novo;
  }
  async update(col, id, alteracoes) {
    return this.#col(col).findOneAndUpdate(
      { id },
      { $set: alteracoes },
      { returnDocument: 'after', projection: { _id: 0 } }
    );
  }
  async remove(col, filtro) {
    const r = await this.#col(col).deleteMany(filtro);
    return r.deletedCount;
  }
  async limpar() {
    await Promise.all(COLECOES.map((c) => this.#col(c).deleteMany({})));
  }
  async fechar() {
    await this.cliente.close();
  }
}

export async function criarStore() {
  if (process.env.MONGODB_URI) {
    try {
      const store = await MongoStore.conectar(process.env.MONGODB_URI, process.env.MONGODB_DB);
      console.log(`[dados] Conectado ao MongoDB (banco: ${process.env.MONGODB_DB || 'cirurgia_conectada'}).`);
      return store;
    } catch (erro) {
      console.error('\n[dados] Não foi possível conectar ao MongoDB.');
      console.error(`        Motivo: ${erro.message}`);
      console.error('        Confira no arquivo .env:');
      console.error('        - se o endereço MONGODB_URI está correto (usuário, senha e nome do cluster);');
      console.error('        - no MongoDB Atlas, se o seu IP está liberado em Network Access;');
      console.error('        - no MongoDB local, se o serviço do MongoDB está ligado.\n');
      process.exit(1);
    }
  }
  const arquivo = process.env.DATA_FILE || path.resolve('data', 'db.json');
  console.log(`[dados] MONGODB_URI não definida — usando armazenamento local em ${arquivo}`);
  return new FileStore(arquivo);
}
