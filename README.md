# Agendamento DAS

Aplicacao de agendamento feita com HTML, CSS, JavaScript, Node.js, Express e PostgreSQL. O backend usa arquitetura MVC e o Express entrega a interface e a API no mesmo endereco.

## Funcionalidades

- Cadastro e login de pacientes com senha armazenada em hash.
- Sessao persistida no PostgreSQL em cookie HttpOnly.
- Protecao CSRF nas operacoes que alteram dados.
- Consulta de especialidades, medicos e horarios.
- Agendamento, consulta dos proprios agendamentos e cancelamento.
- Acesso administrativo separado para consultar e cancelar qualquer agendamento.
- Cadastro publico sempre cria pacientes; somente um administrador existente pode promover uma conta a administradora diretamente no banco.

## Requisitos

- Node.js e npm.
- PostgreSQL em execucao.

## Instalacao e atualizacao

1. Pare qualquer instancia do servidor.
2. Faca um backup do banco antes de aplicar alteracoes.
3. Para um banco novo, crie `agendamento_das` e execute `db/schema.sql`.
4. Para o banco usado pela versao anterior do projeto, execute **uma vez** `db/migrations/001_add_accounts_and_access.sql` no banco existente. Essa migracao preserva agendamentos antigos. Eles ficam sem conta associada e aparecem apenas na area administrativa; nao sao automaticamente vinculados a uma conta usando somente CPF.
5. Na raiz do projeto, instale as dependencias:

   ```powershell
   npm.cmd install
   ```

6. Copie `.env.example` para `.env`. Configure `DATABASE_URL` e substitua `SESSION_SECRET` por um segredo aleatorio:

   ```powershell
   node --input-type=module -e "import { randomBytes } from 'node:crypto'; console.log(randomBytes(48).toString('hex'))"
   ```

   Guarde esse valor somente no `.env`; nao o publique nem o envie ao Git.
7. Inicie o servidor:

   ```powershell
   npm.cmd run dev
   ```

8. Acesse `http://localhost:3335`. O endpoint `GET /api/health` verifica a conexao com PostgreSQL. A tabela de sessoes e criada automaticamente pelo servidor.

## Criar uma conta administradora

1. Crie uma conta normalmente pela tela de cadastro.
2. No pgAdmin, execute no banco do projeto, trocando o CPF pelo da conta:

   ```sql
   UPDATE users
   SET role = 'admin'
   WHERE cpf = '12345678901';
   ```

3. Saia e entre novamente para atualizar o papel exibido na interface. As rotas administrativas verificam o papel atual no banco a cada requisicao.

## Organizacao MVC

- `src/models`: consultas e persistencia PostgreSQL.
- `src/controllers`: validacao e regras de aplicacao.
- `src/routes`: mapeamento dos endpoints.
- `src/middleware`: autenticacao, autorizacao por papel e CSRF.
- `src/app.js`: composicao do Express, middleware e rotas.
- `src/server.js`: inicializacao do servidor.
- `public`: interface do navegador.
- `db`: schema inicial e migracoes SQL.

As senhas sao protegidas com bcrypt; sessoes usam armazenamento PostgreSQL e cookies `HttpOnly`, `SameSite=Lax` e `Secure` em producao. O cadastro nao verifica a titularidade do CPF por telefone ou outro canal, portanto esta versao e adequada para demonstracao com dados ficticios, nao para uso clinico ou dados reais.
