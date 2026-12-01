# Agendamento DAS — versão simples

Sistema demonstrativo de consultas feito com HTML, CSS, JavaScript, Node.js, Express e PostgreSQL. O servidor Express entrega a interface e a API no mesmo endereço.

## Funcionalidades

- Listar especialidades e médicos.
- Consultar horários livres por médico e data.
- Criar agendamentos e impedir reserva duplicada do mesmo horário.
- Consultar agendamentos pelo CPF e cancelar um agendamento ativo.

## Requisitos

- Node.js e npm.
- PostgreSQL em execução.

## Configuração

1. Crie um banco PostgreSQL chamado `agendamento_das`.
2. Execute o script `db/schema.sql` nesse banco. Ele cria as tabelas e inclui dados de exemplo; pode ser executado novamente sem duplicar os médicos e especialidades de exemplo.
3. Na raiz desta pasta, instale os pacotes:

   ```powershell
   npm install
   ```

4. Copie `.env.example` para `.env` e ajuste `DATABASE_URL` com usuário, senha, host e nome do seu banco.
5. Inicie o servidor:

   ```powershell
   npm run dev
   ```

   No PowerShell do Windows, use `npm.cmd` caso a política de execução bloqueie `npm.ps1`.
6. Abra `http://localhost:3335`.

O endpoint `GET /api/health` permite verificar se a API alcança o PostgreSQL. Os agendamentos e pacientes deste exemplo são dados de demonstração; CPF não é autenticação de identidade.
