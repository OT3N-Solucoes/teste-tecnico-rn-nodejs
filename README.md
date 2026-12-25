# RotaCerta: teste técnico (sênior)

App de motoristas de entrega em **React Native (Expo) + TypeScript**, com API em **Node.js + Express** e SQLite.

O projeto simula um produto em produção: há chamados abertos por usuários e funcionalidades na fila. Seu trabalho é diagnosticar e corrigir os problemas, implementar o que falta e registrar suas decisões. Não reescreva a aplicação do zero.

**Tempo: no máximo 5 horas.** Ao chegar no limite, pare e descreva o que ficou de fora e como faria. Preferimos menos itens bem resolvidos a todos pela metade.

---

## Como rodar

Você precisa de Node 22.13 ou superior (recomendado: 24) e de um simulador iOS, um emulador Android ou um celular com Expo Go. Não é preciso Docker nem banco externo.

```bash
git clone https://github.com/OT3N-Solucoes/teste-tecnico-rn-nodejs.git
cd teste-tecnico-rn-nodejs
```

**API**

```bash
cd backend
npm install
npm run seed
npm run dev
```

A API sobe em `http://localhost:3333`. O comando `npm run seed` pode ser repetido quando você quiser voltar ao estado inicial. Reinicie a API depois de rodá-lo.

**App** (em outro terminal)

```bash
cd mobile
npm install
npm start
```

O app descobre sozinho o IP da máquina que está rodando o Expo. Se precisar apontar para outro endereço, defina `EXPO_PUBLIC_API_URL` (veja `mobile/.env.example`).

Em celular físico, o aparelho e o computador precisam estar na mesma rede Wi-Fi, e o firewall precisa liberar as portas 8081 e 3333.

**Usuários de teste:** `ana@rotacerta.dev`, `bruno@rotacerta.dev`, `carla@rotacerta.dev` (há dez no total, veja `backend/src/seed.ts`). A senha de todos é `senha123`.

**Comandos úteis**

| Onde | Comando | O que faz |
|---|---|---|
| `backend` | `npm test` | Testes da API |
| `backend` | `npm run stress:accept` | Vários motoristas aceitam a mesma entrega ao mesmo tempo |
| `mobile` | `npm test` | Testes do app |
| ambos | `npm run typecheck` | Checagem de tipos |

---

## Regras do produto

1. Uma entrega passa por `available` → `accepted` → `in_transit` → `delivered`, sempre nessa ordem.
2. Uma entrega pertence a um único motorista a partir do aceite.
3. Cada motorista pode ter no máximo **5 entregas ativas** (`accepted` + `in_transit`).
4. Telefone e endereço completo do cliente só podem ser vistos pelo motorista responsável. Em entregas disponíveis, os demais veem apenas nome e bairro.
5. A operação é toda no Brasil, e o "dia" do motorista segue o horário de Brasília (`America/Sao_Paulo`).

### Comportamentos intencionais

Estes pontos fazem parte do cenário e não devem ser removidos:

- **Latência simulada** de 200 a 1200 ms nas rotas da API, para imitar a rede móvel. Envie o header `x-no-latency: 1` para desligá-la em uma chamada, ou ajuste por variável de ambiente (`backend/.env.example`).
- **Token de acesso com 60 segundos de vida**, para que a renovação aconteça durante o teste.
- **Refresh token de uso único.** É uma exigência de segurança. Reutilizar um token encerra as sessões do motorista.
- **Consulta de elegibilidade** (`eligibility.ts`), que representa um serviço externo e lento.

---

## Parte 1: chamados abertos

Os relatos estão como chegaram. Um chamado pode ter mais de uma causa, no app, na API ou nos dois.

### ENT-101: Dois motoristas para a mesma entrega

> "Ontem dois motoristas apareceram no mesmo endereço para buscar o mesmo pacote. Os dois juram que aceitaram no app e que ficou tudo certo. Também já vimos motorista com mais de 5 entregas ativas, e o sistema não deveria deixar."

### ENT-102: Lista de entregas muito lenta

> "Abrir a lista demora demais, e de manhã, quando todo mundo entra junto, o sistema inteiro engasga, até as telas que não têm nada a ver com a lista."

### ENT-103: A lista mostra entregas da aba errada

> "Toco em 'Concluídas' e aparecem as disponíveis. Às vezes é só quando troco de aba rápido. Mas também acontece com o celular parado na mesa: a lista estava certa e, depois de alguns segundos, muda sozinha."

### ENT-104: O app desloga sozinho

> "Várias vezes por dia o app me joga para a tela de login no meio do trabalho. Eu não toquei em nada."

### ENT-105: Ganhos do dia não batem

> "Fiz três entregas ontem, a última depois das 22h. O app mostra um valor que não é o que eu recebi, e parte do dinheiro aparece no dia seguinte."

### ENT-106: Alerta da auditoria de segurança

> "A auditoria informou que um motorista autenticado consegue acessar e alterar dados que não são dele. Informou também que a busca de entregas é explorável. O relatório detalhado ainda não chegou."

---

## Parte 2: funcionalidades

### ENT-110: Confirmar entrega, inclusive sem internet

Hoje a entrega em rota não pode ser concluída pelo app. Muitas entregas acontecem em garagens e áreas sem sinal, então a confirmação precisa funcionar offline.

**API:** crie `POST /deliveries/:id/complete`

```
Idempotency-Key: <chave única gerada pelo app para esta confirmação>

{ "recipientName": "Maria Souza", "deliveredAt": "2026-01-31T18:20:00.000Z" }
```

- Só o motorista responsável pode concluir, e só uma entrega `in_transit`.
- `recipientName` é obrigatório. `deliveredAt` é o momento da confirmação **no aparelho**, não o da sincronização. Valide valores que não fazem sentido.
- Em caso de sucesso, responde `200` com o mesmo formato do detalhe da entrega.
- Repetir a chamada com a mesma chave devolve sucesso, sem registrar a conclusão duas vezes.
- A conclusão gera um evento `delivered` em `delivery_events` e entra nos ganhos do dia correto.

**App**

- Na tela de detalhe de uma entrega em rota, o motorista informa quem recebeu e confirma.
- Sem conexão, a confirmação fica salva no aparelho, sobrevive ao fechamento do app e é enviada quando a internet volta.
- O motorista consegue ver que há confirmações aguardando envio.
- Uma falha temporária é tentada de novo. Uma recusa definitiva da API não pode ficar em repetição infinita nem sumir sem aviso.

`@react-native-async-storage/async-storage` e `@react-native-community/netinfo` já estão instalados. Usá-los é opcional.

**Para simular a falta de internet em desenvolvimento**, pare a API (Ctrl+C) e mantenha o Expo rodando. O modo avião também corta a conexão com o Expo, e o app pode não reabrir.

### ENT-111 (opcional): Rolagem infinita

A lista mostra só as 20 primeiras entregas. Carregue as próximas conforme o motorista rola a tela e permita puxar para atualizar. Faça este item apenas se sobrar tempo.

---

## O que entregar

1. **O código**, em um repositório Git com commits pequenos e legíveis.
2. **Testes automatizados** para o que você considerar mais arriscado. No mínimo, cubra o aceite concorrente (ENT-101) e a repetição da confirmação com a mesma chave (ENT-110).
3. **Um `DIAGNOSTICO.md` na raiz** com, para cada chamado: como reproduziu, a causa raiz, a correção, as alternativas descartadas e uma evidência de antes e depois. Seja breve; meia página por chamado é suficiente.
4. No mesmo arquivo, **o que ficou de fora**, outros problemas que você notou e quanto tempo usou.

### Sugestão de divisão do tempo

| Etapa | Tempo |
|---|---|
| Rodar o projeto e ler o código | 25 min |
| Parte 1 (seis chamados) | 2 h 10 |
| ENT-110 | 1 h 15 |
| Testes | 20 min |
| `DIAGNOSTICO.md` | 20 min |
| Folga ou ENT-111 | 30 min |

---

## Como avaliamos

| Dimensão | O que buscamos |
|---|---|
| Diagnóstico | Causa raiz separada do sintoma, reprodução antes da correção |
| Consistência | Regras do produto mantidas sob concorrência e repetição |
| React Native | Efeitos, estado assíncrono, offline e ciclo de vida do app |
| Segurança | Autorização e entrada de dados tratadas como classe de problema, não caso a caso |
| Proporção | Soluções simples e adequadas ao tamanho do problema |
| Comunicação | Documento claro e honesto sobre limitações |

Você pode usar bibliotecas adicionais, documentação e ferramentas de IA. Na conversa seguinte, vamos pedir que você explique suas decisões e altere partes do código ao vivo.

---

## API

Todas as rotas, exceto `/health` e `/auth/*`, exigem `Authorization: Bearer <accessToken>`. Erros seguem o formato `{ "error": { "code", "message" } }`.

| Método | Rota | Descrição |
|---|---|---|
| GET | `/health` | Verificação de saúde |
| POST | `/auth/login` | `{ email, password }` → tokens e motorista |
| POST | `/auth/refresh` | `{ refreshToken }` → novo par de tokens |
| GET | `/deliveries` | Filtros: `status`, `q`, `page`, `perPage` |
| GET | `/deliveries/:id` | Detalhe |
| POST | `/deliveries/:id/accept` | Aceitar |
| POST | `/deliveries/:id/start` | Iniciar rota |
| GET | `/earnings` | Ganhos do dia. Filtro: `date` (AAAA-MM-DD) |
