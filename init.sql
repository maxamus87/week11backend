CREATE TABLE IF NOT EXISTS books (
  id             SERIAL PRIMARY KEY,
  title          VARCHAR(255) NOT NULL,
  author         VARCHAR(255) NOT NULL,
  genre          VARCHAR(100),
  published_year INT,
  is_available   BOOLEAN DEFAULT true
);

CREATE TABLE IF NOT EXISTS directors (
  id   SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS genres (
  id   SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS movies (
  id             SERIAL PRIMARY KEY,
  title          TEXT NOT NULL,
  director_id    INT NOT NULL REFERENCES directors(id),
  genre_id       INT NOT NULL REFERENCES genres(id),
  release_year   INT,
  is_watched     BOOLEAN DEFAULT false,
  created_at     TIMESTAMP DEFAULT now()
);

CREATE TABLE IF NOT EXISTS customers (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id   SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS products (
  id             SERIAL PRIMARY KEY,
  name           TEXT NOT NULL,
  category_id    INT NOT NULL REFERENCES categories(id),
  price          NUMERIC(10,2) NOT NULL,
  stock_quantity INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS orders (
  id          SERIAL PRIMARY KEY,
  customer_id INT NOT NULL REFERENCES customers(id),
  order_date  TIMESTAMP DEFAULT now(),
  status      TEXT DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS order_items (
  id         SERIAL PRIMARY KEY,
  order_id   INT NOT NULL REFERENCES orders(id),
  product_id INT NOT NULL REFERENCES products(id),
  quantity   INT NOT NULL DEFAULT 1,
  unit_price NUMERIC(10,2) NOT NULL
);
