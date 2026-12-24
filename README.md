# Catálogo de produtos

Catálogo com listagem filtrada, ordenada e paginada, e cadastro de produtos. Projeto de estudo, em construção.

| Pasta | O que é | Stack |
|---|---|---|
| [`api/`](api/) | API REST | Java 25, Spring Boot 4, Flyway, MySQL 9.7 |
| [`web/`](web/) | Tela | Angular 22, TypeScript, Vitest |

## Como rodar

Precisa do **JDK 25** no `JAVA_HOME`, do **Node 24.15 ou mais novo** e do **Docker** ligado.

```bash
# Terminal 1: API em http://localhost:8080 (sobe o MySQL sozinha, na porta 3307)
cd api
./mvnw spring-boot:run      # no Windows: .\mvnw.cmd spring-boot:run

# Terminal 2: tela em http://localhost:4200
cd web
npm ci
npm start                   # no PowerShell, se der erro de execução de scripts: npm.cmd start
```

## Testes

```bash
cd api && ./mvnw verify               # sobe um MySQL descartável com Testcontainers
cd web && npm test -- --watch=false
```
