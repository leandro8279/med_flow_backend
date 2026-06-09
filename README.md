# Med-Flow — Hospital Management API

API REST para gerenciamento hospitalar, construída com **Node.js**, **TypeScript** e **Express**, seguindo os princípios de **Clean Architecture**, **Domain-Driven Design (DDD)** e **SOLID**.

---

## Sumário

- [Visão Geral](#visão-geral)
- [Tecnologias](#tecnologias)
- [Pré-requisitos](#pré-requisitos)
- [Configuração do Ambiente](#configuração-do-ambiente)
- [Rodando o Projeto](#rodando-o-projeto)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [Autenticação](#autenticação)
- [Roles e Permissões](#roles-e-permissões)
- [Endpoints](#endpoints)
  - [Health Check](#health-check)
  - [Autenticação](#autenticação-1)
  - [Usuários](#usuários)
  - [Pacientes](#pacientes)
  - [Agendamentos](#agendamentos)
  - [Internações](#internações)
  - [Alas e Leitos](#alas-e-leitos)
  - [Prontuários](#prontuários)
  - [Medicamentos](#medicamentos)
  - [Exames](#exames)
  - [Farmácia](#farmácia)
  - [Faturamento](#faturamento)
  - [Notificações](#notificações)
  - [Recursos Humanos](#recursos-humanos)
  - [Fornecedores](#fornecedores)
  - [Logs de Auditoria](#logs-de-auditoria)
  - [Métricas](#métricas)
- [Modelos de Dados](#modelos-de-dados)
- [Variáveis de Ambiente](#variáveis-de-ambiente)
- [Coleção Insomnia](#coleção-insomnia)

---

## Visão Geral

O **Med-Flow** é um sistema de gerenciamento hospitalar que cobre os principais fluxos operacionais de uma unidade de saúde:

- **Autenticação** com JWT (access + refresh token), bloqueio por tentativas falhas e auditoria de acessos
- **Controle de acesso por papel** (RBAC) com 7 roles distintas
- **Prontuários de pacientes** com histórico de alterações, alergias, condições crônicas e conformidade com a LGPD
- **Agendamento de consultas** com lista de espera, reagendamento, confirmação e notificações
- **Internações e leitos** com gestão de alas, transferências e alta médica
- **Logs de auditoria** automáticos para todas as operações sensíveis

---

## Tecnologias

| Categoria | Tecnologia |
|---|---|
| Runtime | Node.js 20 |
| Linguagem | TypeScript 5 |
| Framework | Express 5 |
| ORM | TypeORM 1 |
| Banco de dados | PostgreSQL |
| Fila de mensagens | BullMQ + Redis |
| Validação | Zod 4 |
| Autenticação | JWT (jsonwebtoken) |
| Criptografia | bcryptjs + AES-256-GCM |
| Logging | Pino + pino-http |
| Testes | Vitest |

---

## Pré-requisitos

- Node.js >= 20
- PostgreSQL >= 14
- Redis >= 6 *(opcional — a API funciona sem Redis, apenas sem filas de eventos)*
- pnpm ou npm

---

## Configuração do Ambiente

Copie o arquivo de exemplo e preencha as variáveis:

```bash
cp .env.example .env
```

As variáveis obrigatórias são:

```env
DATABASE_URL=postgresql://usuario:senha@localhost:5432/hospital_db
JWT_SECRET=sua-chave-secreta-com-minimo-32-caracteres
ENCRYPTION_KEY=sua-chave-de-32-caracteres-exata!
```

Veja a seção [Variáveis de Ambiente](#variáveis-de-ambiente) para a lista completa.

---

## Rodando o Projeto

```bash
# Instalar dependências
npm install

# Desenvolvimento (hot reload)
npm run dev

# Produção
npm run build
npm start

# Popular banco com dados iniciais
npm run db:seed

# Testes
npm test
npm run test:unit
npm run test:integration
npm run test:coverage
```

A API estará disponível em `http://localhost:5000`.

---

## Estrutura do Projeto

```
src/
├── modules/
│   ├── auth/               # Login, registro, tokens
│   ├── users/              # Gerenciamento de usuários
│   ├── patients/           # Prontuários e dados clínicos
│   ├── appointments/       # Agendamentos e lista de espera
│   └── hospitalizations/   # Internações, leitos e alas
└── shared/
    ├── infra/
    │   ├── http/           # Express, middlewares, rotas
    │   ├── database/       # TypeORM, seed
    │   └── events/         # BullMQ, RabbitMQ
    ├── helpers/            # Logger, utilitários
    └── errors/             # Classes de erro da aplicação
```

Cada módulo segue a mesma estrutura interna:

```
módulo/
├── controllers/    # Adapta HTTP → serviço
├── services/       # Regras de negócio (casos de uso)
├── entities/       # Entidades TypeORM
├── repositories/   # Interface + implementação de acesso ao banco
├── schemas/        # Schemas Zod de validação
├── routes/         # Definição das rotas Express
└── factories/      # Injeção de dependência
```

---

## Autenticação

A API usa **JWT Bearer Token**. Inclua o header em todas as rotas protegidas:

```
Authorization: Bearer <access_token>
```

**Fluxo de autenticação:**

1. `POST /api/auth/login` → recebe `access_token` (15 min) e `refresh_token` (7 dias)
2. Quando o `access_token` expirar, use `POST /api/auth/refresh` com o `refresh_token`
3. Para encerrar a sessão, use `POST /api/auth/logout`

**Proteções:**
- Bloqueio temporário após múltiplas tentativas de login falhas
- Todos os acessos e tentativas são registrados em `login_attempts`
- Refresh tokens são invalidados após uso (rotação automática)

---

## Roles e Permissões

| Role | Descrição |
|---|---|
| `ADMIN` | Acesso total ao sistema |
| `DOCTOR` | Acesso a pacientes, consultas, internações e prescrições |
| `NURSE` | Leitura de pacientes, consultas e internações; registro de alergias |
| `RECEPTIONIST` | Gerenciamento de agendamentos e cadastro de pacientes |
| `PHARMACIST` | Acesso a prescrições e medicamentos |
| `FINANCIAL` | Acesso a dados de faturamento e internação |
| `PATIENT` | Acesso apenas ao próprio prontuário e consultas |

---

## Endpoints

### URL Base

```
http://localhost:5000/api
```

---

### Health Check

#### `GET /health`

Verifica o status da API e a conectividade com o banco de dados. Não requer autenticação.

**Resposta 200:**
```json
{
  "status": "ok",
  "timestamp": "2026-06-02T20:00:00.000Z",
  "uptime": 3600,
  "environment": "development",
  "database": {
    "connected": true,
    "latencyMs": 4
  },
  "memory": {
    "heapUsedMb": 45,
    "heapTotalMb": 64
  }
}
```

Retorna `503` com `"status": "degraded"` quando o banco está inacessível.

---

### Autenticação

#### `POST /auth/login`

Autentica o usuário e retorna o par de tokens.

**Body:**
```json
{
  "cpf": "461.404.200-75",
  "password": "SuaSenha@123"
}
```

**Resposta 200:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 900,
  "user": {
    "id": "uuid",
    "name": "Dr. João Silva",
    "email": "joao@hospital.com",
    "role": "DOCTOR"
  }
}
```

---

#### `POST /auth/register`

Cria um novo usuário no sistema.

**Autenticação:** `ADMIN`

**Body:**
```json
{
  "name": "Dr. João Silva",
  "cpf": "111.444.777-35",
  "email": "joao.silva@hospital.local",
  "password": "Senha@123456",
  "role": "DOCTOR",
  "crm": "123456",
  "crmState": "SP"
}
```

---

#### `POST /auth/refresh`

Renova o access token usando um refresh token válido.

**Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Resposta 200:** mesmo formato do login.

---

#### `POST /auth/logout`

Invalida o refresh token da sessão atual.

**Autenticação:** Requerida

**Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Resposta:** `204 No Content`

---

#### `GET /auth/me`

Retorna os dados do usuário autenticado.

**Autenticação:** Requerida

**Resposta 200:**
```json
{
  "id": "uuid",
  "name": "Dr. João Silva",
  "email": "joao@hospital.com",
  "role": "DOCTOR",
  "crm": "123456",
  "crmState": "SP"
}
```

---

### Usuários

> Acesso restrito a `ADMIN`.

#### `GET /users`

Lista usuários com paginação.

**Query params:**

| Param | Tipo | Padrão | Descrição |
|---|---|---|---|
| `page` | number | 1 | Página |
| `limit` | number | 20 | Itens por página |
| `role` | string | — | Filtrar por role |

---

#### `GET /users/:id`

Retorna os detalhes de um usuário.

---

#### `PATCH /users/:id`

Atualiza dados de um usuário.

**Body (todos opcionais):**
```json
{
  "name": "Novo Nome",
  "email": "novo@email.com",
  "role": "NURSE",
  "isActive": true,
  "isBlocked": false
}
```

---

#### `DELETE /users/:id`

Remove permanentemente um usuário.

**Resposta:** `204 No Content`

---

### Pacientes

#### `GET /patients`

Lista pacientes com paginação e filtros.

**Autenticação:** `ADMIN`, `DOCTOR`, `NURSE`, `RECEPTIONIST`

**Query params:**

| Param | Tipo | Descrição |
|---|---|---|
| `page` | number | Página (padrão: 1) |
| `limit` | number | Itens por página (padrão: 20) |
| `search` | string | Busca por nome, email ou prontuário |
| `isActive` | boolean | Filtrar por status |
| `sort` | string | Ex: `name:asc`, `createdAt:desc` |

---

#### `POST /patients`

Cadastra um novo paciente.

**Autenticação:** `ADMIN`, `DOCTOR`, `RECEPTIONIST`

**Body:**
```json
{
  "name": "Maria da Silva",
  "cpf": "987.654.321-00",
  "email": "maria@email.com",
  "phone": "11999998888",
  "birthDate": "1990-05-15",
  "gender": "FEMALE",
  "bloodType": "O+",
  "address": {
    "street": "Rua das Flores",
    "number": "123",
    "neighborhood": "Centro",
    "city": "São Paulo",
    "state": "SP",
    "zipCode": "01001000"
  },
  "guardian": {
    "name": "José da Silva",
    "cpf": "111.222.333-44",
    "relationship": "Pai",
    "phone": "11988887777"
  }
}
```

> O campo `guardian` é obrigatório para menores de idade.

O número de prontuário é gerado automaticamente no formato `HOSP-ANO-SEQUENCIAL`.

---

#### `GET /patients/:id`

Retorna o prontuário completo do paciente.

**Autenticação:** `ADMIN`, `DOCTOR`, `NURSE`, `RECEPTIONIST`, `PATIENT` *(apenas o próprio)*

---

#### `PATCH /patients/:id`

Atualiza dados do prontuário.

**Autenticação:** `ADMIN`, `DOCTOR`, `RECEPTIONIST`

**Body (todos opcionais):**
```json
{
  "phone": "11888887777",
  "email": "novo@email.com",
  "bloodType": "A+",
  "address": { "city": "Campinas" }
}
```

---

#### `DELETE /patients/:id`

Soft delete do paciente (o registro permanece no banco marcado como deletado).

**Autenticação:** `ADMIN`

**Resposta:** `204 No Content`

---

#### `POST /patients/:id/reactivate`

Reativa um paciente deletado.

**Autenticação:** `ADMIN`

---

#### `GET /patients/:id/history`

Retorna o histórico completo de alterações do prontuário.

**Autenticação:** `ADMIN`, `DOCTOR`, `NURSE`

**Resposta 200:**
```json
[
  {
    "id": "uuid",
    "field": "phone",
    "oldValue": "11999998888",
    "newValue": "11888887777",
    "changedBy": "uuid-do-usuario",
    "createdAt": "2026-06-02T10:00:00.000Z"
  }
]
```

---

#### `GET /patients/:id/timeline`

Retorna a linha do tempo clínica consolidada do paciente, com eventos de múltiplos módulos ordenados cronologicamente (mais recente primeiro). Suporta filtragem por tipo de evento e paginação.

**Autenticação:** `ADMIN`, `DOCTOR`, `NURSE`, `PATIENT` (paciente só acessa o próprio)

**Query params:**

| Parâmetro | Tipo   | Descrição                                                                                                         |
|-----------|--------|-------------------------------------------------------------------------------------------------------------------|
| `types`   | string | Filtro de tipos separados por vírgula. Valores: `APPOINTMENT`, `HOSPITALIZATION`, `MEDICAL_ENTRY`, `PRESCRIPTION`, `EXAM_ORDER`, `DISPENSATION`. Omitir retorna todos. |
| `page`    | number | Página (padrão: `1`)                                                                                              |
| `limit`   | number | Itens por página (padrão: `20`)                                                                                   |

**Resposta 200:**
```json
{
  "data": [
    {
      "type": "APPOINTMENT",
      "date": "2026-05-10T14:00:00.000Z",
      "summary": "Consulta scheduled — Dr. João Silva",
      "data": { }
    },
    {
      "type": "EXAM_ORDER",
      "date": "2026-04-22T09:30:00.000Z",
      "summary": "Pedido de exame: Hemograma Completo (pending)",
      "data": { }
    }
  ],
  "total": 42,
  "page": 1,
  "limit": 20,
  "totalPages": 3
}
```

---

#### `POST /patients/:id/allergies`

Adiciona uma alergia ao prontuário.

**Autenticação:** `ADMIN`, `DOCTOR`, `NURSE`

**Body:**
```json
{
  "substance": "Penicilina",
  "severity": "SEVERE",
  "reaction": "Urticária e dificuldade respiratória"
}
```

**Valores de `severity`:** `MILD` · `MODERATE` · `SEVERE` · `LIFE_THREATENING`

---

#### `DELETE /patients/:id/allergies/:allergyId`

Remove uma alergia do prontuário.

**Autenticação:** `ADMIN`, `DOCTOR`

**Resposta:** `204 No Content`

---

#### `POST /patients/:id/chronic-conditions`

Registra uma condição crônica.

**Autenticação:** `ADMIN`, `DOCTOR`

**Body:**
```json
{
  "condition": "Diabetes Mellitus Tipo 2",
  "cid10": "E11",
  "diagnosedAt": "2020-03-10"
}
```

---

#### `GET /patients/:id/export`

Exporta todos os dados pessoais do paciente (conformidade LGPD).

**Autenticação:** `ADMIN`, `PATIENT` *(apenas o próprio)*

---

#### `POST /patients/:id/anonymize`

Anonimiza irreversivelmente os dados pessoais do paciente, mantendo apenas dados clínicos agregados.

**Autenticação:** `ADMIN`

> ⚠️ **Ação irreversível.** Conforme a LGPD, os dados não podem ser recuperados após a anonimização.

---

### Agendamentos

#### `GET /appointments`

Lista agendamentos com paginação e filtros.

**Autenticação:** Requerida (pacientes veem apenas os próprios)

**Query params:**

| Param | Tipo | Descrição |
|---|---|---|
| `page` | number | Página (padrão: 1) |
| `limit` | number | Itens por página (padrão: 20) |
| `patientId` | UUID | Filtrar por paciente |
| `doctorId` | UUID | Filtrar por médico |
| `status` | string | `SCHEDULED`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `NO_SHOW` |
| `from` | ISO 8601 | Data de início do período |
| `to` | ISO 8601 | Data de fim do período |
| `sort` | string | Ex: `scheduledAt:asc`, `createdAt:desc` |

---

#### `POST /appointments`

Cria um novo agendamento.

**Autenticação:** `ADMIN`, `DOCTOR`, `RECEPTIONIST`

**Body:**
```json
{
  "patientId": "uuid-do-paciente",
  "doctorId": "uuid-do-medico",
  "scheduledAt": "2026-06-15T10:00:00.000Z",
  "durationMinutes": 30,
  "type": "REGULAR",
  "reason": "Consulta de rotina",
  "parentAppointmentId": null
}
```

**Valores de `type`:** `REGULAR` · `RETURN` · `EMERGENCY` · `TELEMEDICINE`

---

#### `GET /appointments/:id`

Retorna os detalhes de um agendamento.

**Autenticação:** Requerida

---

#### `POST /appointments/:id/confirm`

Confirma um agendamento.

**Autenticação:** `ADMIN`, `RECEPTIONIST`, `PATIENT`

---

#### `POST /appointments/:id/cancel`

Cancela um agendamento.

**Autenticação:** `ADMIN`, `DOCTOR`, `RECEPTIONIST`

**Body:**
```json
{
  "reason": "Paciente não compareceu",
  "addToWaitList": true
}
```

Quando `addToWaitList` é `true`, o paciente é automaticamente adicionado à lista de espera para o mesmo médico.

---

#### `POST /appointments/:id/reschedule`

Reagenda uma consulta.

**Autenticação:** `ADMIN`, `DOCTOR`, `RECEPTIONIST`, `PATIENT`

**Body:**
```json
{
  "scheduledAt": "2026-06-20T14:00:00.000Z",
  "durationMinutes": 45,
  "reason": "Conflito de agenda"
}
```

---

#### `GET /appointments/doctor/:doctorId/waitlist`

Retorna a lista de espera de um médico.

**Autenticação:** `ADMIN`, `DOCTOR`, `RECEPTIONIST`

**Resposta 200:**
```json
[
  {
    "id": "uuid",
    "patientId": "uuid",
    "doctorId": "uuid",
    "preferredDate": "2026-06-15",
    "status": "WAITING",
    "createdAt": "2026-06-02T09:00:00.000Z"
  }
]
```

**Valores de status:** `WAITING` · `NOTIFIED` · `SCHEDULED` · `EXPIRED`

---

### Internações

#### `GET /hospitalizations`

Lista internações com paginação.

**Autenticação:** `ADMIN`, `DOCTOR`, `NURSE`

**Query params:** `page`, `limit`

---

#### `POST /hospitalizations/admit`

Registra a admissão de um paciente.

**Autenticação:** `ADMIN`, `DOCTOR`

**Body:**
```json
{
  "patientId": "uuid-do-paciente",
  "bedId": "uuid-do-leito",
  "admittingDoctorId": "uuid-do-medico",
  "diagnosisAtAdmission": "Pneumonia bacteriana",
  "admittedAt": "2026-06-02T08:00:00.000Z",
  "authorizedDays": 7,
  "dailyRate": 850.00
}
```

---

#### `POST /hospitalizations/:id/discharge`

Registra a alta do paciente e libera o leito.

**Autenticação:** `ADMIN`, `DOCTOR`

**Body:**
```json
{
  "dischargeReason": "Recuperação completa",
  "dischargeCondition": "Estável",
  "notes": "Acompanhamento ambulatorial em 15 dias"
}
```

---

#### `POST /hospitalizations/:id/transfer`

Transfere o paciente para outro leito.

**Autenticação:** `ADMIN`, `DOCTOR`, `NURSE`

**Body:**
```json
{
  "toBedId": "uuid-do-novo-leito",
  "reason": "Necessidade de leito de UTI"
}
```

---

#### `GET /hospitalizations/AverstayHospitalization`

Retorna o relatório de média de permanência dos pacientes internados.

**Autenticação:** `ADMIN`, `DOCTOR`, `NURSE`

---

#### `GET /hospitalizations/beds`

Lista todos os leitos com seus status e ocupação atual.

**Autenticação:** `ADMIN`, `DOCTOR`, `NURSE`, `RECEPTIONIST`

---

### Alas e Leitos

#### `GET /wards/wards`

Lista todas as alas hospitalares cadastradas.

**Autenticação:** `ADMIN`, `DOCTOR`, `NURSE`, `RECEPTIONIST`

---

#### `POST /wards/wards`

Cria uma nova ala hospitalar.

**Autenticação:** `ADMIN`

**Body:**
```json
{
  "name": "UTI Adulto",
  "type": "ICU",
  "floor": 3,
  "building": "Bloco A"
}
```

**Valores de `type`:** `GENERAL` · `ICU` · `PEDIATRIC` · `MATERNITY` · `SURGICAL` · `EMERGENCY` · `PSYCHIATRIC`

---

#### `POST /wards/wards/:id/beds`

Adiciona um leito a uma ala existente.

**Autenticação:** `ADMIN`

**Body:**
```json
{
  "wardId": "uuid-da-ala",
  "number": "101-A",
  "type": "STANDARD"
}
```

**Valores de `type`:** `STANDARD` · `ICU` · `ISOLATION` · `PEDIATRIC` · `MATERNITY`

---

#### `PATCH /wards/beds/:id/status`

Atualiza o status operacional de um leito (limpeza, manutenção, reserva, etc.).

**Autenticação:** `ADMIN`, `NURSE`

**Body:**
```json
{
  "status": "CLEANING"
}
```

**Valores de `status`:** `AVAILABLE` · `OCCUPIED` · `CLEANING` · `MAINTENANCE` · `RESERVED`

---

#### `GET /wards/beds`

Lista todos os leitos com seus tipos e status atuais.

**Autenticação:** `ADMIN`, `DOCTOR`, `NURSE`, `RECEPTIONIST`

---

### Prontuários

#### `GET /medical-records/patient/:patientId`

Retorna o prontuário completo do paciente, incluindo todas as entradas clínicas e prescrições.

**Autenticação:** `ADMIN`, `DOCTOR`, `NURSE`

---

#### `POST /medical-records/:id/entries`

Adiciona uma nova entrada clínica ao prontuário.

**Autenticação:** `ADMIN`, `DOCTOR`, `NURSE`

**Body:**
```json
{
  "type": "CLINICAL_EVOLUTION",
  "content": "Paciente apresenta melhora significativa do quadro respiratório após antibioticoterapia.",
  "cid10": "J18.9"
}
```

**Valores de `type`:** `CLINICAL_EVOLUTION` · `ANAMNESIS` · `PHYSICAL_EXAM` · `PROCEDURE` · `OBSERVATION`

---

#### `POST /medical-records/:id/entries/:entryId/sign`

Assina digitalmente uma entrada clínica, gerando um hash de assinatura e registrando o horário da assinatura.

**Autenticação:** `DOCTOR`

---

#### `POST /medical-records/:id/entries/:entryId/amendments`

Adiciona uma emenda (retificação) a uma entrada clínica existente. A entrada original é marcada como emendada e o histórico é preservado.

**Autenticação:** `DOCTOR`, `NURSE`

**Body:**
```json
{
  "content": "Retificação: paciente relatou alergia a penicilina não registrada anteriormente."
}
```

---

#### `POST /medical-records/:id/prescriptions`

Cria uma nova prescrição médica vinculada ao prontuário. Suporta medicamentos controlados e data de validade.

**Autenticação:** `DOCTOR`

**Body:**
```json
{
  "cid10": "J18.9",
  "isControlled": false,
  "validUntil": "2026-06-10T00:00:00.000Z",
  "notes": "Administrar com as refeições",
  "items": [
    {
      "medicationId": "uuid-do-medicamento",
      "dosage": "500mg",
      "frequency": "8/8 horas",
      "duration": "7 dias",
      "instructions": "Via oral",
      "quantity": 21
    }
  ]
}
```

---

### Medicamentos

> Prefixo: `/medications`

#### `GET /medications`

Lista todos os medicamentos cadastrados.

**Autenticação:** `ADMIN`, `DOCTOR`, `NURSE`, `PHARMACIST`, `RECEPTIONIST`

**Query params:**

| Param | Tipo | Descrição |
|---|---|---|
| `page` | number | Página (padrão: 1) |
| `limit` | number | Itens por página (padrão: 20) |

---

#### `POST /medications`

Cadastra um novo medicamento.

**Autenticação:** `ADMIN`, `PHARMACIST`

**Body:**
```json
{
  "name": "Amoxicilina",
  "genericName": "Amoxicilina tri-hidratada",
  "activeIngredient": "Amoxicilina",
  "concentration": "500mg",
  "pharmaceuticalForm": "Cápsula",
  "manufacturer": "EMS",
  "anvisa": "1234567890123",
  "isControlled": false,
  "controlledClass": null,
  "minStock": 100
}
```

---

#### `GET /medications/:id`

Retorna os detalhes de um medicamento.

**Autenticação:** `ADMIN`, `DOCTOR`, `NURSE`, `PHARMACIST`

---

#### `PATCH /medications/:id`

Atualiza dados de um medicamento. Todos os campos são opcionais.

**Autenticação:** `ADMIN`, `PHARMACIST`

**Body:** mesmos campos do `POST`, todos opcionais.

---

#### `GET /medications/:id/interactions`

Lista as interações medicamentosas conhecidas para um medicamento.

**Autenticação:** `ADMIN`, `PHARMACIST`, `DOCTOR`

---

#### `GET /medications/stock/alerts`

Retorna medicamentos com estoque abaixo do mínimo configurado.

**Autenticação:** `ADMIN`, `PHARMACIST`

---

#### `POST /medications/:id/batches`

Registra um novo lote de um medicamento no estoque.

**Autenticação:** `ADMIN`, `PHARMACIST`

**Body:**
```json
{
  "batchNumber": "LOTE-2026-001",
  "supplierId": "uuid-do-fornecedor",
  "quantity": 500,
  "manufacturingDate": "2026-01-01T00:00:00.000Z",
  "expirationDate": "2028-01-01T00:00:00.000Z",
  "purchasePrice": 3.50
}
```

---

#### `POST /medications/:id/batches/:batchId/block`

Bloqueia um lote específico (ex.: recall, suspeita de contaminação).

**Autenticação:** `ADMIN`, `PHARMACIST`

**Resposta:** `200 OK`

---

### Exames

> Prefixo: `/exams`

#### `GET /exams/types`

Lista todos os tipos de exame disponíveis.

**Autenticação:** `ADMIN`, `DOCTOR`, `NURSE`, `PHARMACIST`, `RECEPTIONIST`

---

#### `POST /exams/orders`

Solicita um exame para um paciente.

**Autenticação:** `DOCTOR`

**Body:**
```json
{
  "medicalRecordId": "uuid-do-prontuario",
  "examTypeId": "uuid-do-tipo-de-exame",
  "priority": "ROUTINE",
  "clinicalInfo": "Suspeita de pneumonia bacteriana"
}
```

**Valores de `priority`:** `ROUTINE` · `URGENT` · `CRITICAL`

---

#### `GET /exams/orders`

Lista todas as solicitações de exame.

**Autenticação:** `ADMIN`, `DOCTOR`, `NURSE`

**Query params:**

| Param | Tipo | Descrição |
|---|---|---|
| `page` | number | Página (padrão: 1) |
| `limit` | number | Itens por página (padrão: 20) |

---

#### `POST /exams/orders/:id/result`

Registra o resultado de um exame solicitado.

**Autenticação:** `ADMIN`, `DOCTOR`

**Body:**
```json
{
  "result": { "hemoglobina": "14.2 g/dL", "leucocitos": "8500/mm³" },
  "isCritical": false
}
```

---

### Farmácia

> Prefixo: `/pharmacy`

#### `GET /pharmacy/medications`

Lista todos os medicamentos disponíveis na farmácia.

**Autenticação:** `ADMIN`, `DOCTOR`, `NURSE`, `PHARMACIST`, `RECEPTIONIST`

---

#### `GET /pharmacy/medications/:id/interactions`

Retorna as interações medicamentosas de um medicamento específico.

**Autenticação:** `ADMIN`, `PHARMACIST`, `DOCTOR`

---

#### `GET /pharmacy/stock/alerts`

Lista medicamentos com estoque crítico (abaixo do mínimo).

**Autenticação:** `ADMIN`, `PHARMACIST`

---

#### `POST /pharmacy/dispense`

Realiza a dispensação de um medicamento para um paciente com base em uma prescrição.

**Autenticação:** `ADMIN`, `PHARMACIST`

**Body:**
```json
{
  "prescriptionId": "uuid-da-prescricao",
  "medicationId": "uuid-do-medicamento",
  "patientId": "uuid-do-paciente",
  "quantity": 21,
  "batchId": "uuid-do-lote",
  "secondCheckBy": "uuid-do-segundo-farmaceutico"
}
```

> O campo `secondCheckBy` é opcional e indica a dupla checagem por outro farmacêutico.

---

#### `POST /pharmacy/returns`

Registra a devolução de um medicamento dispensado.

**Autenticação:** `ADMIN`, `PHARMACIST`

**Body:**
```json
{
  "dispensationId": "uuid-da-dispensacao",
  "reason": "Paciente recusou o medicamento",
  "quantity": 7,
  "destination": "RESTOCK"
}
```

**Valores de `destination`:** `RESTOCK` · `DISCARD`

---

#### `GET /pharmacy/returns`

Lista o histórico de devoluções e dispensações.

**Autenticação:** `ADMIN`, `PHARMACIST`

---

### Faturamento

> Prefixo: `/billing`

#### `GET /billing/bills`

Lista todas as contas hospitalares com paginação.

**Autenticação:** `ADMIN`, `FINANCIAL`

**Query params:**

| Param | Tipo | Descrição |
|---|---|---|
| `page` | number | Página (padrão: 1) |
| `limit` | number | Itens por página (padrão: 20) |

---

#### `GET /billing/bills/:id`

Retorna os detalhes de uma conta, incluindo itens, glosas e descontos.

**Autenticação:** `ADMIN`, `FINANCIAL`

---

#### `POST /billing/bills/:id/items`

Adiciona um item de cobrança a uma conta aberta.

**Autenticação:** `ADMIN`, `FINANCIAL`

**Body:**
```json
{
  "description": "Raio-X de tórax",
  "tussCode": "40901129",
  "cbhpmCode": "3.01.03.09-0",
  "quantity": 1,
  "unitPrice": 180.00
}
```

---

#### `POST /billing/bills/:id/discount`

Aplica um desconto ao valor total da conta.

**Autenticação:** `FINANCIAL`

**Body:**
```json
{
  "discountAmount": 50.00
}
```

> O desconto máximo é controlado pela variável de ambiente `MAX_DISCOUNT_PERCENT` (padrão: 20%).

---

#### `POST /billing/bills/:id/close`

Fecha uma conta, impedindo novos itens de serem adicionados.

**Autenticação:** `ADMIN`, `FINANCIAL`

**Resposta:** `200 OK`

---

#### `POST /billing/bills/:id/glosas`

Registra uma glosa (contestação de cobrança) em um item da conta.

**Autenticação:** `ADMIN`, `FINANCIAL`

**Body:**
```json
{
  "billItemId": "uuid-do-item",
  "reason": "Procedimento não coberto pelo plano",
  "amount": 180.00
}
```

> `billItemId` é opcional; quando omitido, a glosa se aplica à conta inteira.

---

#### `GET /billing/ListInsurancePlan`

Lista todos os planos de saúde conveniados.

**Autenticação:** `ADMIN`, `FINANCIAL`, `RECEPTIONIST`, `PATIENT`

---

### Notificações

> Prefixo: `/notifications`

#### `GET /notifications`

Lista todas as notificações do usuário autenticado.

**Autenticação:** Requerida

**Query params:**

| Param | Tipo | Descrição |
|---|---|---|
| `page` | number | Página (padrão: 1) |
| `limit` | number | Itens por página (padrão: 20) |

---

#### `PATCH /notifications/:id/read`

Marca uma notificação como lida.

**Autenticação:** Requerida

**Resposta:** `200 OK`

---

#### `POST /notifications/:id/confirm`

Confirma o recebimento de uma notificação que requer ação (ex.: confirmação de consulta).

**Autenticação:** Requerida

**Resposta:** `200 OK`

---

#### `PATCH /notifications/read-all`

Marca todas as notificações do usuário autenticado como lidas.

**Autenticação:** Requerida

**Resposta:** `200 OK`

---

#### `GET /notifications/preferences`

Retorna as preferências de notificação do usuário autenticado (quais tipos de notificação estão habilitados para cada canal).

**Autenticação:** Requerida

---

#### `PATCH /notifications/preferences/:type`

Cria ou atualiza a preferência de um tipo específico de notificação.

**Autenticação:** Requerida

**Parâmetro de rota `type`:** identificador do tipo de notificação (ex.: `APPOINTMENT_REMINDER`, `APPOINTMENT_CANCELLED`, `EXAM_RESULT_READY`, etc.)

**Body:**
```json
{
  "inApp": true,
  "email": false,
  "sms": false
}
```

---

### Recursos Humanos

> Prefixo: `/human-resources`
>
> Acesso restrito a `ADMIN`.

#### `GET /human-resources/staff`

Lista todos os funcionários cadastrados.

**Resposta 200:**
```json
[
  {
    "id": "uuid",
    "name": "Dra. Ana Costa",
    "role": "DOCTOR",
    "department": "Cardiologia",
    "isActive": true
  }
]
```

---

#### `POST /human-resources/schedules`

Cria uma escala de trabalho para um funcionário.

**Body:**
```json
{
  "staffId": "uuid-do-funcionario",
  "date": "2026-06-10",
  "startTime": "07:00",
  "endTime": "19:00",
  "type": "REGULAR"
}
```

**Valores de `type`:** `REGULAR` · `OVERTIME` · `ON_CALL` · `HOLIDAY`

---

#### `GET /human-resources/schedules`

Lista todas as escalas de trabalho.

**Query params:**

| Param | Tipo | Descrição |
|---|---|---|
| `page` | number | Página (padrão: 1) |
| `limit` | number | Itens por página (padrão: 20) |

---

#### `POST /human-resources/leaves`

Registra um afastamento para um funcionário.

**Body:**
```json
{
  "staffId": "uuid-do-funcionario",
  "type": "SICK",
  "startDate": "2026-06-10",
  "endDate": "2026-06-15",
  "reason": "Síndrome gripal"
}
```

**Valores de `type`:** `VACATION` · `SICK` · `MATERNITY` · `PATERNITY` · `BEREAVEMENT` · `OTHER`

---

#### `PATCH /human-resources/leaves/:id/approve`

Aprova um afastamento pendente.

**Resposta:** `200 OK`

---

### Fornecedores

> Prefixo: `/suppliers`
>
> Acesso restrito a `ADMIN`.

#### `GET /suppliers`

Lista todos os fornecedores cadastrados.

**Query params:**

| Param | Tipo | Descrição |
|---|---|---|
| `page` | number | Página (padrão: 1) |
| `limit` | number | Itens por página (padrão: 20) |

---

#### `POST /suppliers`

Cadastra um novo fornecedor.

**Body:**
```json
{
  "name": "MedSupply Distribuidora Ltda",
  "cnpj": "12.345.678/0001-99",
  "phone": "11999998888",
  "email": "contato@medsupply.com.br",
  "address": {
    "street": "Av. Paulista",
    "number": "1000",
    "city": "São Paulo",
    "state": "SP",
    "zipCode": "01310100"
  }
}
```

---

#### `GET /suppliers/:id`

Retorna os detalhes de um fornecedor.

---

#### `PATCH /suppliers/:id`

Atualiza dados de um fornecedor. Todos os campos são opcionais.

**Body:** mesmos campos do `POST`, todos opcionais.

---

#### `DELETE /suppliers/:id`

Remove permanentemente um fornecedor.

**Autenticação:** `ADMIN`

**Resposta:** `204 No Content`

---

### Logs de Auditoria

> Prefixo: `/audit-logs`
>
> Acesso restrito a `ADMIN`.

#### `GET /audit-logs`

Lista os logs de auditoria com filtros avançados.

**Query params:**

| Param | Tipo | Descrição |
|---|---|---|
| `page` | number | Página (padrão: 1) |
| `limit` | number | Itens por página (padrão: 50, máx: 100) |
| `actorId` | UUID | Filtrar por usuário que realizou a ação |
| `resource` | string | Recurso afetado (ex.: `patients`, `appointments`) |
| `resourceId` | UUID | ID do recurso afetado |
| `action` | string | Ação realizada (ex.: `CREATE`, `UPDATE`, `DELETE`) |
| `from` | ISO 8601 | Data de início do período |
| `to` | ISO 8601 | Data de fim do período |
| `statusCode` | number | Código HTTP da operação |
| `ip` | string | Endereço IP do autor |

**Resposta 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "actorId": "uuid-do-usuario",
      "resource": "patients",
      "resourceId": "uuid-do-paciente",
      "action": "UPDATE",
      "statusCode": 200,
      "ip": "192.168.1.1",
      "createdAt": "2026-06-02T10:00:00.000Z"
    }
  ],
  "total": 150,
  "page": 1,
  "limit": 50
}
```

---

#### `GET /audit-logs/summary`

Retorna um resumo agregado dos logs de auditoria por período.

**Query params:**

| Param | Tipo | Descrição |
|---|---|---|
| `from` | ISO 8601 | Data de início (opcional) |
| `to` | ISO 8601 | Data de fim (opcional) |

---

#### `GET /audit-logs/:id`

Retorna os detalhes completos de um registro de auditoria específico.

---

### Métricas

#### `GET /metrics`

Endpoint de métricas no formato **Prometheus** para scraping por sistemas de monitoramento (ex.: Grafana, Datadog).

Não requer autenticação. Retorna métricas de processo Node.js, uso de memória, heap, event loop, e contadores de requisições HTTP.

**Content-Type:** `text/plain; version=0.0.4; charset=utf-8`

---

## Modelos de Dados

### Enums

**Role:**
`ADMIN` · `DOCTOR` · `NURSE` · `RECEPTIONIST` · `PHARMACIST` · `FINANCIAL` · `PATIENT`

**AppointmentStatus:**
`SCHEDULED` · `CONFIRMED` · `IN_PROGRESS` · `COMPLETED` · `CANCELLED` · `NO_SHOW`

**AppointmentType:**
`REGULAR` · `RETURN` · `EMERGENCY` · `TELEMEDICINE`

**AllergySeverity:**
`MILD` · `MODERATE` · `SEVERE` · `LIFE_THREATENING`

**Gender:**
`MALE` · `FEMALE` · `OTHER` · `PREFER_NOT_TO_SAY`

**HospitalizationStatus:**
`ACTIVE` · `DISCHARGED` · `TRANSFERRED`

**EntryType:**
`CLINICAL_EVOLUTION` · `ANAMNESIS` · `PHYSICAL_EXAM` · `PROCEDURE` · `OBSERVATION`

**BedType:**
`STANDARD` · `ICU` · `ISOLATION` · `PEDIATRIC` · `MATERNITY`

**BedStatus:**
`AVAILABLE` · `OCCUPIED` · `CLEANING` · `MAINTENANCE` · `RESERVED`

**WardType:**
`GENERAL` · `ICU` · `PEDIATRIC` · `MATERNITY` · `SURGICAL` · `EMERGENCY` · `PSYCHIATRIC`

---

### Formato de Erros

Todas as respostas de erro seguem o padrão:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dados inválidos",
    "details": [
      {
        "field": "cpf",
        "message": "CPF inválido",
        "code": "invalid_string"
      }
    ],
    "correlationId": "uuid-da-requisição"
  }
}
```

**Códigos de erro comuns:**

| Código | HTTP | Descrição |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Dados de entrada inválidos |
| `UNAUTHORIZED` | 401 | Token ausente ou inválido |
| `FORBIDDEN` | 403 | Sem permissão para o recurso |
| `NOT_FOUND` | 404 | Recurso não encontrado |
| `CONFLICT` | 409 | Conflito (ex: CPF já cadastrado) |
| `ROUTE_NOT_FOUND` | 404 | Rota inexistente |
| `INTERNAL_ERROR` | 500 | Erro interno do servidor |

Toda requisição recebe um header `X-Correlation-Id` que pode ser usado para rastrear a requisição nos logs.

---

## Variáveis de Ambiente

| Variável | Obrigatória | Descrição |
|---|---|---|
| `NODE_ENV` | Sim | `development` ou `production` |
| `PORT` | Não | Porta da API (padrão: `5000`) |
| `DATABASE_URL` | Sim | Connection string do PostgreSQL |
| `JWT_SECRET` | Sim | Chave secreta JWT (mín. 32 chars) |
| `ENCRYPTION_KEY` | Sim | Chave AES-256 (exatamente 32 chars) |
| `REDIS_URL` | Não | URL do Redis para filas (padrão: `redis://localhost:6379`) |
| `LOG_LEVEL` | Não | Nível de log: `debug`, `info`, `warn`, `error` (padrão: `info`) |
| `LOG_QUERIES` | Não | Logar queries SQL: `true`/`false` |
| `CORS_ORIGINS` | Não | Origens permitidas, separadas por vírgula |
| `MAX_DISCOUNT_PERCENT` | Não | Desconto máximo em faturamento (padrão: `20`) |
| `RABBITMQ_URL` | Não | URL do RabbitMQ (alternativa ao BullMQ) |
| `SMTP_HOST` | Não | Host SMTP para envio de e-mails |
| `SMTP_PORT` | Não | Porta SMTP |
| `SMTP_USER` | Não | Usuário SMTP |
| `SMTP_PASS` | Não | Senha SMTP |
| `SMTP_FROM` | Não | E-mail remetente |

---

## Coleção Insomnia

O arquivo `insomnia.yaml` na raiz do projeto contém a coleção completa de requisições no formato **Insomnia v5**.

**Para importar:**

1. Abra o Insomnia
2. Clique em **Import** → **From File**
3. Selecione o arquivo `insomnia.yaml`
4. Após autenticar via `POST /auth/login`, copie o `accessToken` e cole na variável de ambiente `ACCESS_TOKEN` da coleção

**Variáveis disponíveis na coleção:**

| Variável | Descrição |
|---|---|
| `BASE_URL` | URL base da API (padrão: `http://localhost:5000/api`) |
| `ACCESS_TOKEN` | Token JWT para autenticação |
| `REFRESH_TOKEN` | Token de renovação |
| `USER_ID` | ID de usuário para testes |
| `PATIENT_ID` | ID de paciente para testes |
| `APPOINTMENT_ID` | ID de agendamento para testes |
| `HOSPITALIZATION_ID` | ID de internação para testes |
| `ALLERGY_ID` | ID de alergia para testes |
| `WARD_ID` | ID de ala para testes |
| `BED_ID` | ID de leito para testes |
