-- Criação do banco de dados

CREATE TABLE IF NOT EXISTS insumos (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    quantidade_embalagem NUMERIC(10,2) NOT NULL,
    unidade_medida VARCHAR(10) NOT NULL,
    preco_compra NUMERIC(10,2) NOT NULL,
    custo_unitario NUMERIC(10,6) GENERATED ALWAYS AS (preco_compra / NULLIF(quantidade_embalagem, 0)) STORED
);

CREATE TABLE IF NOT EXISTS produtos (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    preco_venda NUMERIC(10,2) DEFAULT 0.00
);

CREATE TABLE IF NOT EXISTS receita_insumos (
    id SERIAL PRIMARY KEY,
    produto_id INT NOT NULL REFERENCES produtos(id) ON DELETE CASCADE,
    insumo_id INT NOT NULL REFERENCES insumos(id) ON DELETE CASCADE,
    quantidade_usada NUMERIC(10,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS pedidos (
    id SERIAL PRIMARY KEY,
    cliente_nome VARCHAR(100),
    data_pedido TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    data_entrega DATE,
    status VARCHAR(20) DEFAULT 'Pendente'
);

CREATE TABLE IF NOT EXISTS item_pedido (
    id SERIAL PRIMARY KEY,
    pedido_id INT NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    produto_id INT NOT NULL REFERENCES produtos(id),
    quantidade INT NOT NULL,
    preco_unitario NUMERIC(10,2) NOT NULL
);
