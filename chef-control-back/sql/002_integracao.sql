-- PostgreSQL: aplicar uma única vez se as tabelas do antigo Banco já existem.
-- Faça backup do banco antes de aplicar em dados existentes.
BEGIN;
ALTER TABLE insumos ADD COLUMN IF NOT EXISTS quantidade_estoque NUMERIC(18,6) NOT NULL DEFAULT 0;
ALTER TABLE insumos ADD COLUMN IF NOT EXISTS alerta_baixo NUMERIC(18,6) NOT NULL DEFAULT 0;
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS preparo VARCHAR(5000) NOT NULL DEFAULT '';
ALTER TABLE receita_insumos ALTER COLUMN quantidade_usada TYPE NUMERIC(18,6);
ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS detalhes JSON NOT NULL DEFAULT '{}';
UPDATE pedidos SET status = CASE lower(status)
    WHEN 'pendente' THEN 'pendente' WHEN 'em produção' THEN 'producao'
    WHEN 'em producao' THEN 'producao' WHEN 'produção' THEN 'producao'
    WHEN 'pronto' THEN 'pronto' WHEN 'entregue' THEN 'entregue' ELSE status END;
ALTER TABLE pedidos ALTER COLUMN status SET DEFAULT 'pendente';
ALTER TABLE pedidos ALTER COLUMN data_entrega TYPE VARCHAR(10) USING data_entrega::text;
-- Completa o resumo dos pedidos antigos, preservando os campos existentes.
UPDATE pedidos p SET detalhes = json_build_object(
    'total', COALESCE((SELECT SUM(i.quantidade * i.preco_unitario) FROM item_pedido i WHERE i.pedido_id=p.id), 0),
    'itens', COALESCE((SELECT string_agg(i.quantidade || 'x ' || pr.nome, ', ') FROM item_pedido i JOIN produtos pr ON pr.id=i.produto_id WHERE i.pedido_id=p.id), '')
) WHERE detalhes::text = '{}';
CREATE TABLE IF NOT EXISTS entradas (
    id SERIAL PRIMARY KEY,
    insumo_id INTEGER NOT NULL REFERENCES insumos(id),
    detalhes JSON NOT NULL
);
COMMIT;
