CREATE TABLE IF NOT EXISTS products (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(150) NOT NULL,
  category    VARCHAR(100) NOT NULL,
  description TEXT,
  quantity    INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  min_stock   INTEGER NOT NULL DEFAULT 0 CHECK (min_stock >= 0),
  price       NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS movements (
  id         SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  type       VARCHAR(10) NOT NULL CHECK (type IN ('ENTRADA','SAIDA')),
  quantity   INTEGER NOT NULL CHECK (quantity > 0),
  responsible VARCHAR(100),
  note       TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
