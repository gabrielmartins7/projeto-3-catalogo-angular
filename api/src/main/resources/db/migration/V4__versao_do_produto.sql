-- Coluna da trava otimista (veja @Version em Produto.java). Os produtos existentes começam na versão 0.
--
-- ATENÇÃO AO CUSTO. Adicionar coluna no MySQL costuma ser INSTANTÂNEO: só muda a definição. Mas uma tabela
-- com índice FULLTEXT não aceita essa forma, e o MySQL copia a tabela inteira: 57 segundos com 1 milhão de
-- linhas, sem aceitar gravações enquanto copia. Se esta coluna tivesse vindo antes da V3, não custaria nada.
-- Em produção, uma migração destas pede horário combinado ou uma ferramenta como o gh-ost.

-- A cópia recria também o índice de texto, com a configuração DESTA conexão. Sem a linha abaixo, a lista de
-- palavras ignoradas voltaria, e "mesa com gaveta" pararia de ser encontrada.
SET SESSION innodb_ft_enable_stopword = OFF;

ALTER TABLE produto ADD COLUMN versao INT NOT NULL DEFAULT 0;

SET SESSION innodb_ft_enable_stopword = ON;
