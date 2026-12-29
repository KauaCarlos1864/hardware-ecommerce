-- 1. Coluna de imagem nos produtos
ALTER TABLE products
ADD COLUMN IF NOT EXISTS image_url TEXT;

-- 2. Tabela de avaliações
CREATE TABLE IF NOT EXISTS product_reviews (
  id SERIAL PRIMARY KEY,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (product_id, user_id) -- 1 avaliação por usuário/produto
);

-- Exemplos de imagens (pode trocar pelas suas URLs ou imagens em /frontend/public/images/)
UPDATE products SET image_url = '/images/ryzen-5-7600.jpg' WHERE slug = 'amd-ryzen-5-7600';

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'customer',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  slug VARCHAR(200) UNIQUE NOT NULL,
  description TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  stock_qty INT NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  category VARCHAR(80) NOT NULL,
  attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS carts (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cart_items (
  id SERIAL PRIMARY KEY,
  cart_id INT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INT NOT NULL CHECK (quantity > 0),
  UNIQUE (cart_id, product_id)
);

CREATE TABLE IF NOT EXISTS agent_messages (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'model')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Usuário de teste (id = 1) para facilitar os testes antes do JWT
INSERT INTO users (name, email, password_hash, role)
VALUES ('Teste Dev', 'teste@hardware.dev', 'hash_temp_dev', 'customer')
ON CONFLICT (email) DO NOTHING;

-- Seed de produtos de Hardware
INSERT INTO products (name, slug, description, price, stock_qty, category, attributes) VALUES
  ('AMD Ryzen 5 7600', 'amd-ryzen-5-7600', 'Processador 6-Core, 12-Threads, AM5, 5.1GHz Boost.', 1399.90, 12, 'processadores', '{"socket": "AM5", "cores": 6, "threads": 12, "tdp": "65W"}'),
  ('AMD Ryzen 7 7800X3D', 'amd-ryzen-7-7800x3d', 'Processador gamer 8-Core com 3D V-Cache, AM5.', 2699.90, 6, 'processadores', '{"socket": "AM5", "cores": 8, "threads": 16, "tdp": "120W"}'),
  ('Intel Core i5-14400F', 'intel-core-i5-14400f', 'Processador 10-Core, LGA 1700, ótimo custo-benefício.', 1199.00, 15, 'processadores', '{"socket": "LGA1700", "cores": 10, "threads": 16, "tdp": "65W"}'),
  ('Placa-Mãe B650M AM5 DDR5', 'placa-mae-b650m-am5-ddr5', 'Chipset B650, formato Micro-ATX, suporte a DDR5 e PCIe 4.0.', 899.90, 10, 'placas-mae', '{"socket": "AM5", "ramType": "DDR5", "formFactor": "mATX"}'),
  ('Placa-Mãe B760M LGA 1700 DDR5', 'placa-mae-b760m-lga1700-ddr5', 'Chipset B760, formato Micro-ATX, suporte a DDR5.', 849.90, 8, 'placas-mae', '{"socket": "LGA1700", "ramType": "DDR5", "formFactor": "mATX"}'),
  ('RTX 4060 8GB GDDR6', 'rtx-4060-8gb-gddr6', 'Placa de vídeo ideal para 1080p com DLSS 3 e Ray Tracing.', 1999.90, 9, 'placas-de-video', '{"vram": "8GB", "memoryType": "GDDR6", "recommendedPsu": "550W"}'),
  ('RTX 5060 Ti 16GB', 'rtx-5060-ti-16gb', 'Placa de vídeo para 1080p/1440p e tarefas de IA com 16GB VRAM.', 3299.90, 4, 'placas-de-video', '{"vram": "16GB", "memoryType": "GDDR7", "recommendedPsu": "650W"}'),
  ('RX 7600 8GB GDDR6', 'rx-7600-8gb-gddr6', 'Placa de vídeo AMD com excelente desempenho em 1080p.', 1749.90, 11, 'placas-de-video', '{"vram": "8GB", "memoryType": "GDDR6", "recommendedPsu": "550W"}'),
  ('Memória RAM 16GB (2x8GB) DDR5 5600MHz', 'ram-16gb-ddr5-5600', 'Kit dual-channel DDR5 para plataformas modernas.', 429.90, 20, 'memorias', '{"ramType": "DDR5", "capacity": "16GB", "speed": "5600MHz"}'),
  ('Memória RAM 32GB (2x16GB) DDR5 6000MHz', 'ram-32gb-ddr5-6000', 'Kit dual-channel 32GB de alta performance.', 749.90, 14, 'memorias', '{"ramType": "DDR5", "capacity": "32GB", "speed": "6000MHz"}'),
  ('SSD NVMe 1TB PCIe 4.0', 'ssd-nvme-1tb-pcie4', 'Leitura de até 5000MB/s, formato M.2 2280.', 389.90, 25, 'armazenamento', '{"interface": "NVMe PCIe 4.0", "capacity": "1TB"}'),
  ('Fonte 650W 80 Plus Bronze', 'fonte-650w-80plus-bronze', 'Fonte ATX com PFC ativo e cabos pretos.', 329.90, 18, 'fontes', '{"wattage": "650W", "efficiency": "80 Plus Bronze"}')
ON CONFLICT (slug) DO NOTHING;
