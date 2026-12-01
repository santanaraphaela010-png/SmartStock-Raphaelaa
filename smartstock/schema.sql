CREATE TABLE IF NOT EXISTS produtos (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  categoria VARCHAR(60) NOT NULL DEFAULT 'Geral',
  descricao TEXT,
  quantidade INT NOT NULL DEFAULT 0 CHECK (quantidade >= 0),
  estoque_minimo INT NOT NULL DEFAULT 0 CHECK (estoque_minimo >= 0),
  preco NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (preco >= 0),
  data_cadastro TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS movimentacoes (
  id SERIAL PRIMARY KEY,
  produto_id INT NOT NULL REFERENCES produtos(id) ON DELETE CASCADE,
  tipo VARCHAR(10) NOT NULL CHECK (tipo IN ('ENTRADA','SAIDA')),
  quantidade INT NOT NULL CHECK (quantidade > 0),
  observacao TEXT,
  data TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_mov_produto ON movimentacoes(produto_id);
INSERT INTO produtos (nome,categoria,descricao,quantidade,estoque_minimo,preco)
SELECT * FROM (VALUES
 ('Parafuso sextavado M8','Ferragens','Caixa com 100 un.',420,100,42.90),
 ('Luva nitrílica G','EPI','Caixa com 50 pares',18,30,57.00),
 ('Fita adesiva 48mm','Embalagem','Rolo 50 m',150,60,6.50),
 ('Caixa de papelão 40x30','Embalagem','Pacote com 25',9,15,88.00),
 ('Óleo lubrificante 1L','Manutenção','Uso industrial',64,20,31.20)
) v WHERE NOT EXISTS (SELECT 1 FROM produtos);
