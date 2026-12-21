# Garagem

Aplicação web para consultar e gerenciar carros, integrada a uma API REST em Spring Boot.

## Tecnologias

- Java 21 e Spring Boot 3.4
- Spring Data JPA e banco H2
- React, Vite e JavaScript
- API REST com JSON e autenticação JWT

## Pré-requisitos

- JDK 21
- Node.js 20.19+ ou 22.12+ e npm

## Executar localmente

### API

Na raiz do repositório:

```powershell
$bytes = New-Object 'System.Byte[]' 64
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
.\mvnw.cmd "-Dmaven.compiler.proc=full" spring-boot:run
```

No Linux ou macOS:

```bash
export JWT_SECRET="$(openssl rand -base64 64)"
./mvnw -Dmaven.compiler.proc=full spring-boot:run
```

A API fica disponível em `http://localhost:8080`. O banco H2 usa dados de demonstração e é reiniciado quando a API reinicia.

### Frontend

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

O Vite informa o endereço local, normalmente `http://localhost:5173`.

Para usar outra URL da API, copie `frontend/.env.example` para `frontend/.env.local` e ajuste `VITE_API_URL`.

## Funcionalidades

- Login e consulta do perfil
- Listagem paginada e busca por modelo, fabricante e país
- Cadastro, edição e exclusão de carros
- Exportação da frota em CSV
- Interface adaptada para desktop e dispositivos móveis

## Endpoints usados

| Método | Endpoint | Uso |
| --- | --- | --- |
| `POST` | `/api/usuarios/login` | Autenticação |
| `GET` | `/api/usuarios/my-profile` | Perfil da sessão |
| `GET` | `/api/carros` | Listagem paginada |
| `GET` | `/api/carros/search` | Busca por filtros |
| `POST` | `/api/carros` | Cadastro |
| `PUT` | `/api/carros/{id}` | Edição |
| `DELETE` | `/api/carros/{id}` | Exclusão |
| `GET` | `/api/carros/export-cars` | Exportação CSV |

## Build e validação do frontend

Na pasta `frontend`:

```bash
npm run lint
npm run build
```

## Observações

- O logout encerra a sessão no frontend e remove o token local; a API fornecida não possui endpoint de logout.
- Os endpoints de carros da API fornecida não exigem autenticação JWT no backend.
- A busca envia os filtros `modelo`, `fabricante` e `pais` em headers HTTP, conforme o contrato da API.
