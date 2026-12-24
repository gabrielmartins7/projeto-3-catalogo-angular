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

## API

### GET /api/produtos

Lista produtos por página. Todos os parâmetros são opcionais, e os filtros se somam.

| Parâmetro | Exemplo | O que faz | Padrão |
|---|---|---|---|
| `busca` | `cafe` | Começo das palavras do nome, ou começo do SKU, sem diferenciar acento nem maiúscula | |
| `categoria` | `CASA` | `ELETRONICOS`, `LIVROS`, `CASA`, `ESPORTE`, `BRINQUEDOS` ou `BELEZA` | |
| `precoMin`, `precoMax` | `50` | Faixa de preço, com os limites incluídos | |
| `ordem` | `preco,desc` | `nome`, `preco`, `estoque` ou `criadoEm`, com `,asc` ou `,desc` | `nome,asc` |
| `pagina` | `0` | Começa em 0 | `0` |
| `tamanho` | `20` | De 1 a 100 | `20` |

```bash
curl "localhost:8080/api/produtos?busca=cafe&ordem=preco,desc"
```

### GET /api/produtos/rolagem

Os mesmos filtros, sem número de página e sem total. A resposta traz `proximo`; mande esse valor em `cursor` para receber a continuação. `null` quer dizer que acabou.

```json
{ "itens": [ ... ], "proximo": "bm9tZSxhc2N8..." }
```

Com 1 milhão de produtos, a página 45.000 leva 1.320 ms pela listagem comum e 17 ms pela rolagem. As medições e os índices estão em [`api/dados/INDICES.md`](api/dados/INDICES.md).

### Erros

Parâmetro inválido responde `400` em [Problem Details](https://www.rfc-editor.org/rfc/rfc9457), com a mensagem por campo:

```json
{ "title": "Bad Request", "status": 400, "detail": "Dados inválidos", "erros": { "tamanho": "use de 1 a 100" } }
```

O `spring-boot:run` liga o perfil `dev`, que cadastra 24 produtos de exemplo. O `.jar` e os testes não usam esse perfil.

## Testes

```bash
cd api && ./mvnw verify               # sobe um MySQL descartável com Testcontainers
cd web && npm test -- --watch=false
```
