-- Índice de TEXTO (FULLTEXT) para a busca por nome.
--
-- Um índice comum não ajuda "nome LIKE '%cafe%'": ele é ordenado pelo COMEÇO do texto, e aqui o começo
-- é desconhecido. O FULLTEXT guarda cada palavra e em quais produtos ela aparece, como o índice
-- remissivo no fim de um livro. Buscar "cafe" vai direto na palavra.

-- O InnoDB ignora palavras muito comuns do INGLÊS, e nessa lista estão "com", "de" e "la". Desligado,
-- "mesa com gaveta" funciona. SESSION = vale só nesta conexão, durante a criação do índice.
SET SESSION innodb_ft_enable_stopword = OFF;

CREATE FULLTEXT INDEX ft_produto_nome ON produto (nome);

-- Volta ao padrão, porque o Flyway pode reaproveitar a conexão.
SET SESSION innodb_ft_enable_stopword = ON;
