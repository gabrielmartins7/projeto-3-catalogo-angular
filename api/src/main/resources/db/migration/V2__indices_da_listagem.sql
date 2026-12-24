-- Índices da listagem de produtos. As medições com 1 milhão de linhas estão em dados/INDICES.md.
--
-- Um índice é uma cópia ORDENADA de algumas colunas, com o id de cada linha junto. Para
-- "ORDER BY preco LIMIT 20", o MySQL lê as 20 primeiras entradas e para. Sem o índice, ele lê a
-- tabela inteira e ordena, mesmo que só 20 linhas interessem.

-- Um por coluna que a API aceita em "ordem", para a listagem sem categoria.
-- No InnoDB, todo índice secundário já termina com o id. Por isso (nome) atende "ORDER BY nome, id".
CREATE INDEX ix_produto_nome ON produto (nome);
CREATE INDEX ix_produto_preco ON produto (preco);
CREATE INDEX ix_produto_estoque ON produto (estoque);
CREATE INDEX ix_produto_criado_em ON produto (criado_em);

-- Compostos: filtro de categoria + ordenação. A ORDEM das colunas importa: primeiro a comparada com
-- igualdade (categoria = ?), depois a que ordena ou filtra por faixa (nome, preco).
-- É como a lista telefônica por cidade e nome: serve para "todos de Recife em ordem alfabética",
-- mas não ajuda a achar "todos os Silva" de todas as cidades.
CREATE INDEX ix_produto_categoria_nome ON produto (categoria, nome);
CREATE INDEX ix_produto_categoria_preco ON produto (categoria, preco);

-- Índice não é grátis: cada INSERT passa a atualizar todos eles, e eles ocupam disco e memória.
-- Por isso não existe (categoria, estoque) nem (categoria, criado_em): são combinações raras.
