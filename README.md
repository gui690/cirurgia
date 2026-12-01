# Elo

**Seu preparo para a cirurgia, passo a passo.**

Elo é o nome do aplicativo do projeto Cirurgia Conectada. Elo é o que une duas partes, e o app faz isso
entre paciente, equipe de saúde e hospital; o logotipo mostra essa ligação com dois pontos conectados.

Plataforma que centraliza as orientações pré e pós-operatórias entre hospital, equipe de saúde e paciente.
Esta é a implementação da **Entrega 04 — Design da Interface**: identidade visual, catálogo de componentes, as 10 telas
prototipadas, o fluxo navegacional e o fluxo de sintomas do diagrama de sequência, funcionando de ponta a ponta.

- **Interface web** (React + Vite), pensada primeiro para o celular e adaptada para computador.
- **API** (Node.js + Express) com autenticação por token e controle de acesso por perfil.
- **Banco de dados MongoDB.** Sem MongoDB configurado, o sistema usa um arquivo local (`data/db.json`) com a mesma interface, para rodar sem instalar nada.

## Como rodar

Requisitos: Node.js 18 ou superior.

```bash
npm install
npm run build     # compila a interface
npm start         # sobe API + interface em http://localhost:3001
```

Para desenvolver com recarga automática:

```bash
npm run dev       # interface em http://localhost:5173 (API em 3001)
```

### Usando o seu MongoDB

1. Copie o arquivo `.env.example` e renomeie a cópia para `.env` (na raiz do projeto).
2. Em `MONGODB_URI`, cole o endereço do seu banco:
   - MongoDB Atlas: `mongodb+srv://USUARIO:SENHA@SEU-CLUSTER.mongodb.net/`
   - MongoDB local: `mongodb://localhost:27017`
3. Rode `npm start`. Deve aparecer `[dados] Conectado ao MongoDB`.

Com o `MONGODB_URI` vazio, o sistema usa o arquivo local `data/db.json`.

Na primeira execução, com o banco vazio, são criados dados de demonstração. Para recriá-los: `npm run seed`.

### Instalar como aplicativo

O Elo é um aplicativo web instalável (PWA): ganha ícone próprio e abre em janela própria, sem barra de endereço.

- **No computador (Chrome ou Edge):** com `npm start` rodando, abra http://localhost:3001 e clique no ícone de
  instalar, no fim da barra de endereço (ou menu ⋮ → *Transmitir, salvar e compartilhar → Instalar página como app*).
- **No celular:** ao ligar, o terminal mostra o endereço `No celular (mesmo Wi-Fi): http://...`. Com o celular
  no mesmo Wi-Fi, abra esse endereço e use *Adicionar à tela inicial* (Android: menu ⋮; iPhone: botão Compartilhar).
  A instalação completa no celular exige o app publicado num endereço `https://`.

Os dados de saúde (`/api`) nunca ficam guardados no aparelho: sempre vêm do servidor.

### Aplicativo Android

O Elo também é um aplicativo Android de verdade (pasta `android/`, feito com Capacitor).

**Baixar o APK pronto:** a cada atualização do código, o GitHub gera o aplicativo e publica em
[Releases → Elo para Android](https://github.com/gui690/cirurgia/releases/tag/android). No celular, baixe
`Elo.apk` e toque para instalar (o Android vai pedir para permitir a instalação de apps desta fonte).

**Usar:** o app conversa com o servidor do Elo rodando no computador.
1. No computador, rode `npm start` e anote o endereço da linha `No celular (mesmo Wi-Fi): http://...`.
2. Com o celular no mesmo Wi-Fi, abra o Elo e digite esse endereço em "Conectar ao servidor". O app guarda o endereço.

**Gerar o APK no próprio computador** (opcional; requer Node.js 22+ e Android Studio):
```bash
npm run android:sync     # compila a interface e copia para o projeto Android
npm run android:abrir    # abre no Android Studio: Build → Build APK(s)
```

### Contas de demonstração (senha: `cirurgia123`)

| Perfil        | E-mail                          | O que mostra                                                  |
|---------------|---------------------------------|---------------------------------------------------------------|
| Paciente      | maria@email.com                 | Cirurgia em 6 dias, preparo pela metade, resposta da equipe   |
| Paciente      | joao@email.com                  | Cirurgia em 2 dias, sintoma intenso aguardando avaliação      |
| Paciente      | ana@email.com                   | Preparo completo                                              |
| Profissional  | helena@cirurgiaconectada.com    | Painel com alertas, cadastro de cirurgia, avaliação           |
| Administrador | admin@cirurgiaconectada.com     | Gestão de usuários                                            |

Na tela de login, "Contas de demonstração" preenche os campos com um toque.

### Testes

```bash
npm test                                            # API, com banco em memória
MONGODB_URI_TESTE="mongodb://localhost:27017" npm test   # a mesma suíte contra um MongoDB real
```

Os testes cobrem login (UC10), controle de acesso por perfil, confirmação de orientações e checklist
(UC20, UC21, UC30), o fluxo completo do diagrama de sequência (UC40 → UC80), o cadastro de cirurgia (UC60, UC61) e a gestão de usuários (UC50).

## Telas e rastreabilidade

| Tela                    | Rota                               | Perfil        | Caso de uso         | Requisito  |
|-------------------------|------------------------------------|---------------|---------------------|------------|
| 5.1 Login               | `/entrar`                          | Todos         | UC10                | RF01       |
| 5.2 Menu do paciente    | `/paciente`                        | Paciente      | UC20 a UC90         | RF02 a RF06|
| 5.3 Orientações         | `/paciente/orientacoes`            | Paciente      | UC20, UC21          | RF02, RF03 |
| 5.4 Checklist           | `/paciente/checklist`              | Paciente      | UC30                | RF04       |
| 5.5 Registrar sintomas  | `/paciente/sintomas`               | Paciente      | UC40                | RF05       |
| 5.6 Lembretes           | `/paciente/lembretes`              | Paciente      | UC90 (API10)        | RF06       |
| 5.7 Painel              | `/profissional`, `/profissional/pacientes/:id` | Profissional | UC70     | RF09       |
| 5.8 Cadastrar cirurgia  | `/profissional/cirurgias/nova`     | Profissional  | UC60, UC61          | RF07, RF08 |
| 5.9 Avaliar sintomas    | `/profissional/sintomas`, `/profissional/sintomas/:id` | Profissional | UC80 | RF10 |
| 5.10 Gerenciar usuários | `/admin/usuarios`                  | Administrador | UC50                | RF11       |

Fluxo navegacional (seção 7): o login direciona conforme o perfil (paciente → menu; profissional → painel;
administrador → gestão de usuários). Login inválido mostra o erro e mantém o usuário na tela. Qualquer tela
principal leva ao perfil, onde está a opção "Sair da conta".

## Arquitetura (Ator → Boundary → Control → Entity)

```
client/src/pages/*        Boundary  telas (telaSintomas, painelProfissional, ...)
server/app.js             Rotas HTTP: autenticação, perfil e validação de entrada
server/control.js         Control   CirurgiaControl: regras de negócio
server/notificacoes.js              Serviço de notificação (API10)
server/store.js           Entity    MongoDB (ou arquivo local) — usuarios, cirurgias,
                                    orientacoes, checklist, sintomas, lembretes
```

A interface nunca acessa as entidades diretamente: toda leitura e escrita passa pela API e pelo controle,
como pede a regra de comunicação do diagrama de sequência.

## Identidade visual aplicada

A marca usa **tons de roxo**. O documento original propunha azul; a troca vale só para a cor da marca.
Verde, âmbar e vermelho continuam com o significado da Entrega 04 (concluído, atenção e erro), para o
paciente não confundir um aviso com um botão.

| Token          | Cor       | Uso                                                       |
|----------------|-----------|-----------------------------------------------------------|
| Roxo profundo  | `#3E1F86` | Barra superior, nome do aplicativo                        |
| Roxo           | `#6D3FD0` | Botões principais, links, seleção                         |
| Roxo claro     | `#F0EAFD` | Fundo de selos e avisos informativos                      |
| Lilás          | `#E2D6FF` | Texto de apoio sobre o roxo                               |
| Verde          | `#2E9E6B` | Progresso e marcas de concluído                           |
| Verde (texto)  | `#217A52` | Botões de confirmação com texto branco                    |
| Âmbar          | `#F5A623` | Pendências e avisos, sempre com texto escuro              |
| Vermelho       | `#C8433A` | Erros e alertas críticos                                  |
| Fundo          | `#F7F4FC` / `#FFFFFF` | Telas e cartões                               |
| Texto          | `#231B33` | Texto principal                                           |

**Validação de contraste (pedida no documento):** roxo com branco tem 6,4:1, a barra tem 12:1 e o texto de apoio
6,6:1 sobre o fundo. O verde `#2E9E6B` com texto branco tem 3,4:1, abaixo do mínimo de 4,5:1, então ele fica
para barras de progresso e ícones, e os botões de confirmação usam `#217A52` (5,3:1). O âmbar nunca leva texto
branco. A borda dos campos (`#9A88C2`, 3,1:1) atende ao mínimo para componentes de interface.

**Tipografia:** Atkinson Hyperlegible Next, fonte criada para leitores com baixa visão, que diferencia bem letras
parecidas (I/l/1, O/0). Corpo de texto em 17px e áreas de toque de no mínimo 44–52px, pensando em pacientes de diferentes idades.

**Princípios do documento, como foram aplicados:**
- Estado nunca comunicado só por cor: selos "Pendente"/"Confirmada" têm texto e ícone; o checklist mostra a marca e a palavra "OK"/"Falta".
- Feedback em toda ação: botões mostram "Entrando…", "Enviando…", "Salvando…" e ficam bloqueados para evitar envios duplicados; mensagens de sucesso aparecem ao fim.
- Erros aparecem junto do campo, dizendo como corrigir.
- Aviso de emergência fixo na tela de sintomas, com link para ligar 192.
- Navegação por teclado com foco visível, link "Pular para o conteúdo", rótulos para leitores de tela e respeito à preferência de movimento reduzido.

## Decisões tomadas para as pendências de especificação

O documento listou pontos "a definir". Esta implementação adota as opções abaixo, fáceis de mudar se a equipe decidir diferente:

| Pendência | Decisão implementada |
|-----------|----------------------|
| Cadastro de pacientes | Apenas pelo administrador. A tela de login informa que a conta é criada pela equipe do hospital. |
| Confirmação de orientação pode ser desfeita? | Não. A confirmação é registrada com data e hora, como um aceite. |
| Quem marca o checklist | O paciente marca suas etapas. A etapa "Orientações confirmadas" é automática: fica OK quando todas as orientações são confirmadas. |
| Sintoma intenso | Gera alerta imediato ao profissional responsável, aparece em vermelho no topo do painel e no início da fila de avaliação. O paciente vê um aviso para ligar 192 em casos graves. |
| Paciente vê a avaliação? | Sim. A resposta aparece no histórico de sintomas e o paciente recebe um lembrete avisando. |
| Canal e antecedência dos lembretes (UC90) | Notificação dentro do aplicativo. Ao cadastrar a cirurgia são criados: "Confirme as orientações" (na hora), "Siga a orientação de jejum" (véspera, 20h) e "Dia da sua cirurgia". O serviço `server/notificacoes.js` aceita novos canais (e-mail, SMS, push). |
| Seleção do paciente no cadastro de cirurgia | Lista com nome e e-mail. A tela do paciente também tem atalho para cadastrar cirurgia. |
| Ordenação do painel | Alertas primeiro (padrão), data da cirurgia, menor progresso ou nome, mais busca por nome. |
| Desativar ou excluir usuários | Apenas desativar: o acesso é bloqueado na hora e o histórico de saúde fica guardado. |
| Segurança e LGPD | Senhas com hash bcrypt, sessão por token com validade de 8 horas, acesso às rotas controlado por perfil, limite de tentativas de login e dados de saúde servidos sem cache. |

## Plano de testes de usabilidade

O plano da seção 6.1 do documento pode ser aplicado diretamente sobre esta versão, usando as contas de demonstração:
entrar no aplicativo, ler e confirmar uma orientação, acompanhar o checklist, registrar um sintoma, encontrar um lembrete,
cadastrar uma cirurgia, avaliar um sintoma e cadastrar um usuário.

## Capturas de tela

As capturas de todas as telas estão em [`docs/telas/`](docs/telas/) (celular, 390px, e computador, 1280px).
