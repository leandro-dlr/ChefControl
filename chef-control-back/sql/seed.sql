-- Inserção de Insumos
INSERT INTO insumos (nome, quantidade_embalagem, unidade_medida, preco_compra) VALUES
('Chocolate Branco Top Harald', 1050, 'g', 50.90),
('Cobertura Fracionada Sicao Meio Amargo', 1010, 'g', 37.00),
('Chocolate Harald ShipShow Ao Leite', 1010, 'g', 38.00),
('Ovos', 20, 'un', 12.49),
('Farinha de Trigo Dona Maria', 1000, 'g', 4.00),
('Manteiga Betania', 500, 'g', 27.00),
('Açúcar Mascavo Granel', 500, 'g', 8.00),
('Açúcar Cristal Caete', 1000, 'g', 3.29),
('Fermento Royal', 100, 'g', 5.00),
('Bicarbonato de Sódio', 100, 'g', 7.00),
('Nutella', 350, 'g', 30.00),
('Doce de Leite', 350, 'g', 13.00),
('Kinder Bueno White', 39, 'g', 10.00),
('Kit Kat', 41.5, 'g', 6.00);

-- Inserção de Produtos
INSERT INTO produtos (nome, preco_venda) VALUES
('Red', 0.00),
('Red Nutella', 0.00),
('Red Doce de Leite', 0.00),
('3 Chocolates', 0.00),
('Kinder', 0.00),
('Kit Kat', 0.00),
('Tradicional', 0.00),
('Nutella', 0.00),
('Doce de Leite', 0.00);

-- Inserção da Ficha Técnica (Receitas)
INSERT INTO receita_insumos (produto_id, insumo_id, quantidade_usada) VALUES
(1, 1, 170), (1, 4, 2), (1, 5, 500), (1, 6, 250), (1, 7, 150), (1, 8, 120), (1, 9, 4), (1, 10, 3),
(2, 1, 170), (2, 4, 2), (2, 5, 500), (2, 6, 250), (2, 7, 150), (2, 8, 120), (2, 9, 4), (2, 10, 3), (2, 11, 20),
(3, 1, 170), (3, 4, 2), (3, 5, 500), (3, 6, 250), (3, 7, 150), (3, 8, 120), (3, 9, 4), (3, 10, 3), (3, 12, 15),
(4, 1, 70), (4, 2, 70), (4, 3, 90), (4, 4, 2), (4, 5, 450), (4, 6, 200), (4, 7, 120), (4, 8, 100), (4, 9, 4), (4, 10, 3),
(5, 1, 390), (5, 2, 80), (5, 3, 40), (5, 4, 3), (5, 5, 470), (5, 6, 250), (5, 7, 250), (5, 8, 60), (5, 9, 4), (5, 10, 3), (5, 13, 39),
(6, 1, 150), (6, 2, 80), (6, 3, 40), (6, 4, 3), (6, 5, 470), (6, 6, 250), (6, 7, 250), (6, 8, 60), (6, 9, 4), (6, 10, 3), (6, 14, 41.5),
(7, 2, 110), (7, 3, 85), (7, 4, 2), (7, 5, 500), (7, 6, 200), (7, 7, 250), (7, 8, 60), (7, 9, 4), (7, 10, 3),
(8, 2, 110), (8, 3, 85), (8, 4, 2), (8, 5, 500), (8, 6, 200), (8, 7, 250), (8, 8, 60), (8, 9, 4), (8, 10, 3), (8, 11, 20),
(9, 2, 110), (9, 3, 85), (9, 4, 2), (9, 5, 500), (9, 6, 200), (9, 7, 250), (9, 8, 60), (9, 9, 4), (9, 10, 3), (9, 12, 15);
