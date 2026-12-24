# Índices: a listagem com 1 milhão de produtos

Antes dos índices, abrir a listagem fazia o MySQL ler 1 milhão de linhas para mostrar 20. Depois, ele lê cerca de 20.

## Consultas no banco

Tempo do `EXPLAIN ANALYZE`, só da busca dos 20 itens. MySQL 9.7 em Docker, com 512 MB de memória para o InnoDB nos dois casos.

| Consulta | Sem índice | Com índice | Índice usado |
|---|---|---|---|
| Por nome | 432 ms | **0,09 ms** | `ix_produto_nome` |
| Por preço, decrescente | 475 ms | **0,11 ms** | `ix_produto_preco`, lido ao contrário |
| Mais novos primeiro | 399 ms | **0,11 ms** | `ix_produto_criado_em`, lido ao contrário |
| Categoria CASA, por nome | 433 ms | **0,10 ms** | `ix_produto_categoria_nome` |
| Categoria BELEZA, preço de 100 a 110 | 346 ms | **0,13 ms** | `ix_produto_categoria_preco` |
| Contar todos | 84 ms | 77 ms | precisa contar todos de qualquer jeito |
| Contar a categoria CASA | 309 ms | **84 ms** | `ix_produto_categoria_preco` |

## Pela API

Mediana de 5 chamadas, com a aplicação e o banco na mesma máquina. Cerca de 16 ms são o piso da medição.

| Chamada | Tempo |
|---|---|
| `/api/produtos` | 114 ms, quase tudo no `COUNT` |
| `/api/produtos/rolagem` (sem `COUNT`) | **16 ms** |
| `/api/produtos?busca=algodao` (nenhum resultado) | 17 ms |
| `/api/produtos?busca=cafeteira` (50 mil resultados) | 425 ms |
| `/api/produtos?pagina=45000` | **1.320 ms** |
| A mesma página 45.000, por cursor | **17 ms** |

## O que aprendemos

### 1. A direção do desempate decide se o índice serve

| Ordenação | Tempo |
|---|---|
| `ORDER BY preco DESC, id ASC` | 401 ms |
| `ORDER BY preco DESC, id DESC` | 0,11 ms |

O índice guarda `(preco, id)` em ordem crescente e pode ser lido de trás para a frente, mas não com uma coluna em cada direção.

### 2. Um índice novo pode piorar outra consulta

A busca da etapa 2 era `nome LIKE '%algodao%' OR sku LIKE 'algodao%'`, ordenada por nome. Com o índice em `nome`, o MySQL apostou em percorrê-lo até achar 20 resultados. Como não existia nenhum, ele percorreu o índice inteiro, buscando cada linha na tabela:

| Situação | Tempo |
|---|---|
| Sem índice | 0,5 a 0,8 s |
| Com índice, 512 MB de memória | 2,6 s |
| Com índice, 128 MB de memória (o padrão) | cancelada depois de 2 minutos |
| Com índice de texto (`FULLTEXT`) | **0,01 s** |

Por isso a busca trocou o `LIKE '%x%'` pelo `FULLTEXT`. Ela passou a casar o **começo de cada palavra**: "cafe" acha "Cafeteira", mas "teira" não acha mais.

### 3. Página distante custa caro

`LIMIT 900000, 20` lê 900.020 linhas e descarta 900.000. A rolagem por cursor diz ao banco onde parou, e ele vai direto ao ponto.

### 4. Memória conta tanto quanto índice

Dados e índices somam 564 MB, e o MySQL vem com 128 MB de cache. Com pouca memória, a busca por "cafe" levou 1,7 s; com 512 MB, 0,2 s.

### 5. Índice cobra na escrita

| | Sem os índices novos | Com todos |
|---|---|---|
| Carregar 1 milhão de linhas | 14 s, com 128 MB | 64 s, com 512 MB |

Os índices ocupam 424 MB, o triplo dos 140 MB de dados.

## Limitações

- As medições são de uma máquina só. O que importa é a proporção entre os números, não o valor exato.
- Uma busca com muitos resultados ainda precisa ordenar todos eles. Em lojas grandes, isso vai para um motor de busca, como o Elasticsearch.
- O `COUNT` cresce com a tabela. Uma saída comum é mostrar "mais de 10.000 resultados".

## Como reproduzir

Na pasta `api`, com a aplicação no ar (é ela que cria a tabela e os índices):

```powershell
docker compose cp dados/gerar-1-milhao.sql mysql:/tmp/gerar.sql
docker compose exec mysql sh -c "mysql -ucatalogo -pcatalogo catalogo < /tmp/gerar.sql"
docker compose exec mysql mysql -ucatalogo -pcatalogo catalogo
```

Dentro do MySQL, compare a mesma consulta com e sem o índice. `INVISIBLE` esconde o índice do otimizador sem apagá-lo:

```sql
EXPLAIN ANALYZE SELECT * FROM produto ORDER BY nome, id LIMIT 20;

ALTER TABLE produto ALTER INDEX ix_produto_nome INVISIBLE;
EXPLAIN ANALYZE SELECT * FROM produto ORDER BY nome, id LIMIT 20;
ALTER TABLE produto ALTER INDEX ix_produto_nome VISIBLE;
```

O teste [`UsoDeIndicesTest`](../src/test/java/io/github/gabrielmartins7/catalogo/produto/UsoDeIndicesTest.java) protege esse resultado: ele falha se a listagem voltar a ler a tabela inteira.
