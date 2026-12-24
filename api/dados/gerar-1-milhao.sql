-- Gera 1.000.000 de produtos fictícios para medir desempenho. NÃO é migração: rode à mão, só no
-- banco de desenvolvimento. O roteiro está em dados/INDICES.md.
--
-- Pode rodar de novo sem duplicar (INSERT IGNORE pula os SKUs que já existem).
-- Para desfazer: DELETE FROM produto WHERE sku LIKE 'GER-%';

-- Garante que os acentos deste arquivo sejam lidos como UTF-8.
SET NAMES utf8mb4;

INSERT IGNORE INTO produto (sku, nome, descricao, categoria, preco, estoque, criado_em)
WITH
-- digito = 10 linhas, de 0 a 9.
digito AS (
    SELECT 0 AS d UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4
    UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9
),
-- Combina 6 dígitos: 10 x 10 x 10 x 10 x 10 x 10 = 1.000.000 de números, de 0 a 999999.
-- É bem mais rápido que 1 milhão de INSERTs, porque é um comando só.
numero AS (
    SELECT a.d + b.d * 10 + c.d * 100 + e.d * 1000 + f.d * 10000 + g.d * 100000 AS n
    FROM digito a, digito b, digito c, digito e, digito f, digito g
)
SELECT
    CONCAT('GER-', LPAD(n, 7, '0')),                       -- GER-0000042
    -- ELT(posição, a, b, c...) devolve o item da posição. Os restos da divisão variam as combinações.
    CONCAT(
        ELT(1 + n % 20, 'Cadeira', 'Mesa', 'Caneca', 'Mochila', 'Relógio', 'Câmera', 'Lâmpada', 'Tênis',
            'Livro', 'Boneco', 'Perfume', 'Teclado', 'Panela', 'Raquete', 'Tapete', 'Violão', 'Cobertor',
            'Garrafa', 'Bicicleta', 'Cafeteira'),
        ' ',
        -- Só palavras que servem para masculino e feminino: "Mesa leve", "Teclado leve".
        ELT(1 + n DIV 20 % 10, 'premium', 'portátil', 'leve', 'infantil', 'de viagem', 'de luxo',
            'multiuso', 'grande', 'azul', 'verde'),
        ' ', n),
    'Produto gerado para teste de desempenho',
    -- CRC32 embaralha o número. Categorias desiguais, como na vida real: CASA tem 40%, BELEZA só 2%.
    CASE
        WHEN CRC32(CONCAT('c', n)) % 100 < 40 THEN 'CASA'
        WHEN CRC32(CONCAT('c', n)) % 100 < 65 THEN 'ELETRONICOS'
        WHEN CRC32(CONCAT('c', n)) % 100 < 80 THEN 'LIVROS'
        WHEN CRC32(CONCAT('c', n)) % 100 < 92 THEN 'ESPORTE'
        WHEN CRC32(CONCAT('c', n)) % 100 < 98 THEN 'BRINQUEDOS'
        ELSE 'BELEZA'
    END,
    5 + CRC32(CONCAT('p', n)) % 200000 / 100,              -- de 5,00 a 2.004,99
    CRC32(CONCAT('e', n)) % 500,
    -- Espalha as datas pelos 3 anos (94.608.000 segundos) antes de uma data fixa.
    TIMESTAMP('2026-12-01') - INTERVAL CRC32(CONCAT('d', n)) % 94608000 SECOND
FROM numero;

-- Atualiza as estatísticas que o MySQL usa para escolher o índice. Depois de uma carga grande,
-- as antigas (de quando havia 24 linhas) o levariam a escolhas ruins.
ANALYZE TABLE produto;

SELECT COUNT(*) AS produtos FROM produto;
