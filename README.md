# Catálogo de produtos

[![CI](https://github.com/gabrielmartins7/projeto-3-catalogo-angular/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/gabrielmartins7/projeto-3-catalogo-angular/actions/workflows/ci.yml)

Catálogo com listagem filtrada, ordenada e paginada, e cadastro de produtos. Projeto de estudo, com dados fictícios.

- **Filtro na URL:** F5, botão Voltar e link compartilhado preservam a busca.
- **Erro no campo certo:** a API valida, e a tela mostra cada mensagem ao lado do campo.
- **1 milhão de produtos:** índices e rolagem por cursor, com as medições em [`INDICES.md`](api/dados/INDICES.md).
- **Edição simultânea:** quem salva por último é avisado, em vez de apagar a edição do outro.
- **Três idiomas** e **acessibilidade** conferida com axe e teclado.

| Pasta | O que é | Stack |
|---|---|---|
| [`api/`](api/) | API REST | Java 25, Spring Boot 4, Flyway, MySQL 9.7 |
| [`web/`](web/) | Tela | Angular 22, TypeScript, Vitest, Playwright |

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

## Tela

A listagem fica em `/produtos`. Busca, categoria, faixa de preço, ordenação e página moram na URL, então F5, o botão Voltar e links compartilhados preservam o filtro:

```
http://localhost:4200/produtos?busca=cafe&categoria=CASA&ordem=preco,desc
```

O cadastro fica em `/produtos/novo` e a edição em `/produtos/{id}`. Os erros da API aparecem no campo certo, e, se outra pessoa salvou antes, a tela avisa sem perder o que foi digitado.

### Idiomas

Português, inglês e espanhol, trocados no topo da página sem recarregar. Na primeira visita vale o idioma do navegador; depois, a última escolha.

Para acrescentar um texto da tela:

1. Crie a chave em [`pt-br.ts`](web/src/app/idioma/textos/pt-br.ts). O projeto para de compilar até ela existir em `en.ts` e `es.ts`.
2. Use no template: `{{ 'form.salvar' | traduz }}`.

As mensagens de erro da API ficam em [`messages*.properties`](api/src/main/resources), e o idioma vem do header `Accept-Language`.

### Acessibilidade

A tela inteira funciona só com o teclado, e o foco vai para o título quando ela muda. [`acessibilidade.spec.ts`](web/src/app/acessibilidade.spec.ts) roda o [axe](https://github.com/dequelabs/axe-core) em cada situação (lista, erros, conflito) e segue o foco.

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

### Um produto

| Chamada | Resposta |
|---|---|
| `GET /api/produtos/{id}` | `200` com o produto completo, inclusive `versao`; `404` se não existe |
| `POST /api/produtos` | `201` com o header `Location`; `400` com a mensagem por campo |
| `PUT /api/produtos/{id}` | `200` com a versão nova; `400`; `404`; `409` se outra pessoa salvou antes |

O `PUT` exige a `versao` recebida no `GET`. Se ela não for mais a atual, a resposta é `409` e nada é gravado: assim, uma pessoa não apaga sem querer a edição da outra. O `sku` não muda depois do cadastro.

Há corpos de exemplo em [`api/dados/exemplos`](api/dados/exemplos):

```bash
cd api
curl -i -X POST localhost:8080/api/produtos -H "Content-Type: application/json" --data "@dados/exemplos/cadastro.json"
```

### Erros

As mensagens saem em português, inglês ou espanhol, conforme o header `Accept-Language`. Sem ele, ou em outro idioma, saem em português.

Parâmetro inválido responde `400` em [Problem Details](https://www.rfc-editor.org/rfc/rfc9457), com a mensagem por campo:

```json
{ "title": "Bad Request", "status": 400, "detail": "Dados inválidos", "erros": { "tamanho": "use de 1 a 100" } }
```

O `spring-boot:run` liga o perfil `dev`, que cadastra 24 produtos de exemplo. O `.jar` e os testes não usam esse perfil.

## Testes

```bash
cd api && ./mvnw verify               # sobe um MySQL descartável com Testcontainers
cd web && npm test -- --watch=false
cd web && npm run e2e                 # ponta a ponta: Chrome, tela, API e MySQL juntos
```

O `e2e` usa [Playwright](https://playwright.dev/) e o Chrome instalado na máquina. Ele sobe a própria API (8082), a própria tela (4201) e um MySQL descartável, então pode rodar com o ambiente de desenvolvimento ligado. Precisa do Docker e do JDK 25 no `JAVA_HOME`.

| Comando | Para quê |
|---|---|
| `npm run e2e -- --ui` | Escolher um teste e ver cada passo |
| `npx playwright show-report` | Abrir o relatório, com a gravação das falhas |

## Decisões

| Decisão | Por quê | O custo |
|---|---|---|
| API e tela no mesmo repositório | Uma mudança que mexe nas duas entra num commit só | A esteira testa as duas mesmo quando só uma muda |
| Filtro na URL, e não em memória | F5 e links funcionam sem código extra | Todo filtro precisa ser lido e validado a partir de texto |
| Paginação comum na tela, e cursor à parte | A tela precisa do total e de pular para uma página | As últimas páginas da listagem comum são lentas |
| Trava otimista (`versao`) | Ninguém fica bloqueado enquanto outro edita | Quem perde a corrida precisa revisar e salvar de novo |
| Tradução própria, sem biblioteca | Chave faltando não compila | Não há ferramenta pronta para tradutores |
| Poucos testes de ponta a ponta | São os mais lentos; as regras ficam nos testes da API e da tela | Uma combinação rara entre as duas pode escapar |

## O que não tem

Login, exclusão de produtos, imagens e publicação em servidor. O `proxy.conf.mjs` só vale para desenvolvimento: em produção, um servidor web precisa entregar a tela e repassar `/api` para a API.
