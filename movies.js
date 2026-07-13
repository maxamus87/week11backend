const express = require('express');
const pool = require('./dbconnect');
const app = express();

app.use(express.json());

const MOVIE_SELECT = `
  SELECT movies.id, movies.title, directors.name AS director, genres.name AS genre,
         movies.release_year, movies.is_watched, movies.created_at
  FROM movies
  JOIN directors ON directors.id = movies.director_id
  JOIN genres ON genres.id = movies.genre_id
`;

async function getDirectorId(name) {
  const result = await pool.query(
    'INSERT INTO directors (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id',
    [name]
  );
  return result.rows[0].id;
}

async function getGenreId(name) {
  const result = await pool.query(
    'INSERT INTO genres (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id',
    [name]
  );
  return result.rows[0].id;
}

// GET /movies — return all movies
app.get('/movies', async (req, res) => {
  const result = await pool.query(`${MOVIE_SELECT} ORDER BY movies.release_year DESC`);
  res.json(result.rows);
});

// GET /movies/watched — return all watched movies
app.get('/movies/watched', async (req, res) => {
  const result = await pool.query(`${MOVIE_SELECT} WHERE movies.is_watched = true ORDER BY movies.release_year DESC`);
  res.json(result.rows);
});

// GET /movies/stats — return watched vs unwatched counts
app.get('/movies/stats', async (req, res) => {
  const result = await pool.query(
    `SELECT
      COUNT(*) FILTER (WHERE is_watched = true) AS watched,
      COUNT(*) FILTER (WHERE is_watched = false) AS unwatched
    FROM movies`
  );
  res.json(result.rows[0]);
});

// GET /movies/genre/:genre — return all movies matching a specific genre, sorted by title
app.get('/movies/genre/:genre', async (req, res) => {
  const result = await pool.query(
    `${MOVIE_SELECT} WHERE genres.name ILIKE $1 ORDER BY movies.title ASC`,
    [req.params.genre]
  );
  res.json(result.rows);
});

// GET /movies/year/:year — return all movies released in a specific year, sorted by title
app.get('/movies/year/:year', async (req, res) => {
  const result = await pool.query(
    `${MOVIE_SELECT} WHERE movies.release_year = $1 ORDER BY movies.title ASC`,
    [req.params.year]
  );
  res.json(result.rows);
});

// GET /movies/search?title=&director= — search by title and/or director
app.get('/movies/search', async (req, res) => {
  const { title, director } = req.query;
  if (!title && !director) {
    return res.status(400).json({ error: 'Provide at least a title or director query param' });
  }
  const result = await pool.query(
    `${MOVIE_SELECT} WHERE ($1::text IS NULL OR movies.title ILIKE $1) AND ($2::text IS NULL OR directors.name ILIKE $2)`,
    [title ? `%${title}%` : null, director ? `%${director}%` : null]
  );
  res.json(result.rows);
});

// GET /movies/:id — return a single movie by ID
app.get('/movies/:id', async (req, res) => {
  const result = await pool.query(`${MOVIE_SELECT} WHERE movies.id = $1`, [req.params.id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Movie not found' });
  res.json(result.rows[0]);
});

// POST /movies — add a new movie
app.post('/movies', async (req, res) => {
  const { title, director, genre, release_year, is_watched } = req.body;
  if (!title || !director || !genre) {
    return res.status(400).json({ error: 'title, director and genre are required' });
  }
  const directorId = await getDirectorId(director);
  const genreId = await getGenreId(genre);
  const insert = await pool.query(
    'INSERT INTO movies (title, director_id, genre_id, release_year, is_watched) VALUES ($1, $2, $3, $4, $5) RETURNING id',
    [title, directorId, genreId, release_year ?? null, is_watched ?? false]
  );
  const result = await pool.query(`${MOVIE_SELECT} WHERE movies.id = $1`, [insert.rows[0].id]);
  res.status(201).json(result.rows[0]);
});

// PUT /movies/:id — update a movie
app.put('/movies/:id', async (req, res) => {
  const { title, director, genre, release_year, is_watched } = req.body;
  const directorId = director ? await getDirectorId(director) : null;
  const genreId = genre ? await getGenreId(genre) : null;
  const update = await pool.query(
    `UPDATE movies SET
      title = COALESCE($1, title),
      director_id = COALESCE($2, director_id),
      genre_id = COALESCE($3, genre_id),
      release_year = COALESCE($4, release_year),
      is_watched = COALESCE($5, is_watched)
    WHERE id = $6 RETURNING id`,
    [title, directorId, genreId, release_year, is_watched, req.params.id]
  );
  if (update.rows.length === 0) return res.status(404).json({ error: 'Movie not found' });
  const result = await pool.query(`${MOVIE_SELECT} WHERE movies.id = $1`, [update.rows[0].id]);
  res.json(result.rows[0]);
});

// DELETE /movies/:id — remove a movie
app.delete('/movies/:id', async (req, res) => {
  const result = await pool.query(`${MOVIE_SELECT} WHERE movies.id = $1`, [req.params.id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Movie not found' });
  await pool.query('DELETE FROM movies WHERE id = $1', [req.params.id]);
  res.json(result.rows[0]);
});

// GET /customers — return all customers
app.get('/customers', async (req, res) => {
  const result = await pool.query('SELECT * FROM customers ORDER BY name ASC');
  res.json(result.rows);
});

const PRODUCT_SELECT = `
  SELECT products.id, products.name, categories.name AS category,
         products.price, products.stock_quantity
  FROM products
  JOIN categories ON categories.id = products.category_id
`;

// GET /products — return all products
app.get('/products', async (req, res) => {
  const result = await pool.query(`${PRODUCT_SELECT} ORDER BY products.name ASC`);
  res.json(result.rows);
});

// GET /products/:id — return a single product by ID
app.get('/products/:id', async (req, res) => {
  const result = await pool.query(`${PRODUCT_SELECT} WHERE products.id = $1`, [req.params.id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Product not found' });
  res.json(result.rows[0]);
});

async function getOrderWithItems(orderId) {
  const order = await pool.query(
    `SELECT orders.id, customers.name AS customer, orders.order_date, orders.status
     FROM orders
     JOIN customers ON customers.id = orders.customer_id
     WHERE orders.id = $1`,
    [orderId]
  );
  if (order.rows.length === 0) return null;
  const items = await pool.query(
    `SELECT order_items.id, products.name AS product, order_items.quantity, order_items.unit_price
     FROM order_items
     JOIN products ON products.id = order_items.product_id
     WHERE order_items.order_id = $1`,
    [orderId]
  );
  return { ...order.rows[0], items: items.rows };
}

// GET /orders — return all orders (without line items)
app.get('/orders', async (req, res) => {
  const result = await pool.query(
    `SELECT orders.id, customers.name AS customer, orders.order_date, orders.status
     FROM orders
     JOIN customers ON customers.id = orders.customer_id
     ORDER BY orders.order_date DESC`
  );
  res.json(result.rows);
});

// GET /orders/:id — return a single order with its line items
app.get('/orders/:id', async (req, res) => {
  const order = await getOrderWithItems(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

// POST /orders — create a new order with line items
// body: { customer_id, status, items: [{ product_id, quantity, unit_price }] }
app.post('/orders', async (req, res) => {
  const { customer_id, status, items } = req.body;
  if (!customer_id || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'customer_id and a non-empty items array are required' });
  }
  const insert = await pool.query(
    'INSERT INTO orders (customer_id, status) VALUES ($1, COALESCE($2, \'pending\')) RETURNING id',
    [customer_id, status ?? null]
  );
  const orderId = insert.rows[0].id;
  for (const item of items) {
    await pool.query(
      'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES ($1, $2, $3, $4)',
      [orderId, item.product_id, item.quantity ?? 1, item.unit_price]
    );
  }
  res.status(201).json(await getOrderWithItems(orderId));
});

// PUT /orders/:id — update an order's status
app.put('/orders/:id', async (req, res) => {
  const { status } = req.body;
  const update = await pool.query(
    'UPDATE orders SET status = COALESCE($1, status) WHERE id = $2 RETURNING id',
    [status, req.params.id]
  );
  if (update.rows.length === 0) return res.status(404).json({ error: 'Order not found' });
  res.json(await getOrderWithItems(update.rows[0].id));
});

// DELETE /orders/:id — remove an order and its line items
app.delete('/orders/:id', async (req, res) => {
  const order = await getOrderWithItems(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  await pool.query('DELETE FROM order_items WHERE order_id = $1', [req.params.id]);
  await pool.query('DELETE FROM orders WHERE id = $1', [req.params.id]);
  res.json(order);
});

app.listen(3001, () => console.log('Movies API running on http://localhost:3001'));
