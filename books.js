const express = require('express');
const pool = require('./dbconnect');
const app = express();

app.use(express.json());

// GET /books — return all books
app.get('/books', async (req, res) => {
  const result = await pool.query('SELECT * FROM books ORDER BY published_year DESC');
  res.json(result.rows);
});

// GET /books/available — return all available books
app.get('/books/available', async (req, res) => {
  const result = await pool.query('SELECT * FROM books WHERE is_available = true ORDER BY published_year DESC');
  res.json(result.rows);
});

// GET /books/stats — return available vs unavailable counts
app.get('/books/stats', async (req, res) => {
  const result = await pool.query(
    `SELECT
      COUNT(*) FILTER (WHERE is_available = true) AS available,
      COUNT(*) FILTER (WHERE is_available = false) AS unavailable
    FROM books`
  );
  res.json(result.rows[0]);
});

// GET /books/genre/:genre — return all books matching a specific genre, sorted by title
app.get('/books/genre/:genre', async (req, res) => {
  const result = await pool.query(
    'SELECT * FROM books WHERE genre ILIKE $1 ORDER BY title ASC',
    [req.params.genre]
  );
  res.json(result.rows);
});

// GET /books/search?title=&author= — search by title and/or author
app.get('/books/search', async (req, res) => {
  const { title, author } = req.query;
  if (!title && !author) {
    return res.status(400).json({ error: 'Provide at least a title or author query param' });
  }
  const result = await pool.query(
    'SELECT * FROM books WHERE ($1::text IS NULL OR title ILIKE $1) AND ($2::text IS NULL OR author ILIKE $2)',
    [title ? `%${title}%` : null, author ? `%${author}%` : null]
  );
  res.json(result.rows);
});

// GET /books/:id — return a single book by ID
app.get('/books/:id', async (req, res) => {
  const result = await pool.query('SELECT * FROM books WHERE id = $1', [req.params.id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Book not found' });
  res.json(result.rows[0]);
});

// POST /books — add a new book
app.post('/books', async (req, res) => {
  const { title, author, genre, published_year, is_available } = req.body;
  if (!title || !author) {
    return res.status(400).json({ error: 'title and author are required' });
  }
  const result = await pool.query(
    'INSERT INTO books (title, author, genre, published_year, is_available) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [title, author, genre ?? null, published_year ?? null, is_available ?? true]
  );
  res.status(201).json(result.rows[0]);
});

// PUT /books/:id — update a book
app.put('/books/:id', async (req, res) => {
  const { title, author, genre, published_year, is_available } = req.body;
  const result = await pool.query(
    `UPDATE books SET
      title = COALESCE($1, title),
      author = COALESCE($2, author),
      genre = COALESCE($3, genre),
      published_year = COALESCE($4, published_year),
      is_available = COALESCE($5, is_available)
    WHERE id = $6 RETURNING *`,
    [title, author, genre, published_year, is_available, req.params.id]
  );
  if (result.rows.length === 0) return res.status(404).json({ error: 'Book not found' });
  res.json(result.rows[0]);
});

// DELETE /books/:id — remove a book
app.delete('/books/:id', async (req, res) => {
  const result = await pool.query('DELETE FROM books WHERE id = $1 RETURNING *', [req.params.id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Book not found' });
  res.json(result.rows[0]);
});

app.listen(3000, () => console.log('Books API running on http://localhost:3000'));
