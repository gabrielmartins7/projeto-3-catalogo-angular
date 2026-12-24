-- Migração 1. O Flyway roda este arquivo UMA vez e anota na tabela flyway_schema_history.
-- Depois de aplicada, ela não pode mais ser editada: a próxima mudança é um V2__....sql.
-- Se alguém editar, a aplicação não sobe ("checksum mismatch"). É proteção, não defeito.

CREATE TABLE produto (
    id         BIGINT         NOT NULL AUTO_INCREMENT,

    -- SKU: código do produto na loja, legível por gente. Exemplo: 'ELE-0001'.
    sku        VARCHAR(20)    NOT NULL,
    nome       VARCHAR(120)   NOT NULL,
    descricao  VARCHAR(1000)  NULL,

    -- Texto, e não o tipo ENUM do MySQL: categoria nova não exige alterar a coluna.
    categoria  VARCHAR(20)    NOT NULL,

    -- Dinheiro é DECIMAL, nunca FLOAT/DOUBLE. Em ponto flutuante, 0.1 + 0.2 = 0.30000000000000004.
    -- (10,2) = até 10 dígitos, 2 deles depois da vírgula: vai até 99.999.999,99.
    preco      DECIMAL(10, 2) NOT NULL,
    estoque    INT            NOT NULL,

    -- (6) = microssegundos. A aplicação grava sempre em UTC.
    criado_em  DATETIME(6)    NOT NULL,

    PRIMARY KEY (id),
    CONSTRAINT uk_produto_sku UNIQUE (sku),

    -- O banco recusa dado impossível mesmo que o Java tenha um bug.
    CONSTRAINT ck_produto_preco CHECK (preco >= 0),
    CONSTRAINT ck_produto_estoque CHECK (estoque >= 0)
);

-- Só há índice em id e sku, DE PROPÓSITO. Na etapa 3, com 1 milhão de linhas, vamos medir
-- a lentidão e criar os índices certos, com o plano de execução na mão.
