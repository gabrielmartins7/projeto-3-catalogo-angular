-- Produtos fictícios, só para desenvolvimento (perfil "dev").
--
-- R__ = migração REPETÍVEL: roda depois das V, e roda de novo sempre que o arquivo mudar.
-- Por isso o INSERT IGNORE: se o SKU já existe, ele pula a linha em vez de falhar.
INSERT IGNORE INTO produto (sku, nome, descricao, categoria, preco, estoque, criado_em) VALUES
('ELE-0001', 'Fone de ouvido sem fio',     'Bluetooth, 30 horas de bateria',    'ELETRONICOS',  249.90,  35, '2026-11-02 10:00:00'),
('ELE-0002', 'Teclado mecânico',           'Teclas silenciosas, padrão ABNT2',  'ELETRONICOS',  389.00,  12, '2026-11-05 14:30:00'),
('ELE-0003', 'Mouse vertical',             'Alivia a tensão no punho',          'ELETRONICOS',  159.90,   0, '2026-11-10 09:15:00'),
('ELE-0004', 'Monitor 27 polegadas',       'QHD, 100 Hz',                       'ELETRONICOS', 1499.00,   7, '2026-11-18 16:45:00'),
('ELE-0005', 'Carregador USB-C 65 W',      NULL,                                'ELETRONICOS',  179.90,  58, '2026-12-01 08:00:00'),
('LIV-0001', 'Romance de mistério',        'Edição de bolso',                   'LIVROS',        39.90, 120, '2026-10-20 11:00:00'),
('LIV-0002', 'Guia de culinária caseira',  '200 receitas do dia a dia',         'LIVROS',        79.90,  44, '2026-10-28 13:20:00'),
('LIV-0003', 'Atlas ilustrado',            'Capa dura',                         'LIVROS',       129.00,   9, '2026-11-12 10:10:00'),
('LIV-0004', 'Caderno pautado',            '192 páginas',                       'LIVROS',        24.90, 300, '2026-12-03 17:00:00'),
('CAS-0001', 'Cafeteira italiana',         'Alumínio, 6 xícaras',               'CASA',          89.90,  26, '2026-10-15 09:00:00'),
('CAS-0002', 'Café em grãos 1 kg',         'Torra média',                       'CASA',          74.50,  80, '2026-11-01 07:45:00'),
('CAS-0003', 'Jogo de panelas',            '5 peças, antiaderente',             'CASA',         329.00,  15, '2026-11-08 15:00:00'),
('CAS-0004', 'Luminária de mesa',          'LED com 3 temperaturas de cor',     'CASA',         119.90,  33, '2026-11-22 18:30:00'),
('CAS-0005', 'Toalha de banho',            '100% algodão',                      'CASA',          49.90, 150, '2026-12-05 12:00:00'),
('ESP-0001', 'Bola de futebol',            'Tamanho oficial',                   'ESPORTE',       99.90,  40, '2026-10-30 10:30:00'),
('ESP-0002', 'Tapete de ioga',             '6 mm, antiderrapante',              'ESPORTE',       89.90,  22, '2026-11-14 08:20:00'),
('ESP-0003', 'Garrafa térmica 1 L',        'Mantém gelado por 24 horas',        'ESPORTE',      109.90,  65, '2026-11-25 11:40:00'),
('ESP-0004', 'Corda de pular',             NULL,                                'ESPORTE',       29.90,  90, '2026-12-08 09:50:00'),
('BRI-0001', 'Quebra-cabeça 1000 peças',   'Paisagem de montanha',              'BRINQUEDOS',    69.90,  28, '2026-11-03 14:00:00'),
('BRI-0002', 'Blocos de montar',           '250 peças',                         'BRINQUEDOS',   149.90,  17, '2026-11-20 16:00:00'),
('BRI-0003', 'Jogo de memória',            '40 cartas',                         'BRINQUEDOS',    34.90,  73, '2026-12-10 10:00:00'),
('BEL-0001', 'Protetor solar FPS 50',      '200 ml',                            'BELEZA',        64.90, 110, '2026-11-06 13:00:00'),
('BEL-0002', 'Sabonete artesanal',         'Lavanda',                           'BELEZA',        14.90, 210, '2026-11-28 09:30:00'),
('BEL-0003', 'Creme hidratante',           '400 ml',                            'BELEZA',        42.90,  55, '2026-12-12 15:15:00');
