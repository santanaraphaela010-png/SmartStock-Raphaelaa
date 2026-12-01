const router = require('express').Router();
const db = require('../db');
const { HttpError, wrap } = require('../utils');

function validate(b) {
  if (!b.name || !b.category) throw new HttpError(400, 'name e category são obrigatórios');
  if (b.price === undefined || isNaN(b.price) || b.price < 0) throw new HttpError(400, 'price inválido');
  if (b.quantity !== undefined && (!Number.isInteger(b.quantity) || b.quantity < 0)) throw new HttpError(400, 'quantity inválida');
  if (b.min_stock !== undefined && (!Number.isInteger(b.min_stock) || b.min_stock < 0)) throw new HttpError(400, 'min_stock inválido');
}

router.get('/', wrap(async (req, res) => {
  const { search, category } = req.query;
  const params = [];
  let sql = 'SELECT * FROM products WHERE 1=1';
  if (search) { params.push(`%${search}%`); sql += ` AND (name ILIKE $${params.length} OR description ILIKE $${params.length})`; }
  if (category) { params.push(category); sql += ` AND category = $${params.length}`; }
  sql += ' ORDER BY id DESC';
  const { rows } = await db.query(sql, params);
  res.json(rows);
}));

router.get('/:id', wrap(async (req, res) => {
  const { rows } = await db.query('SELECT * FROM products WHERE id = $1', [req.params.id]);
  if (!rows[0]) throw new HttpError(404, 'Produto não encontrado');
  res.json(rows[0]);
}));

router.post('/', wrap(async (req, res) => {
  validate(req.body);
  const { name, category, description = null, quantity = 0, min_stock = 0, price } = req.body;
  const { rows } = await db.query(
    `INSERT INTO products (name, category, description, quantity, min_stock, price)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [name, category, description, quantity, min_stock, price]
  );
  res.status(201).json(rows[0]);
}));

router.put('/:id', wrap(async (req, res) => {
  validate(req.body);
  const { name, category, description = null, quantity = 0, min_stock = 0, price } = req.body;
  const { rows } = await db.query(
    `UPDATE products SET name=$1, category=$2, description=$3, quantity=$4, min_stock=$5, price=$6
     WHERE id=$7 RETURNING *`,
    [name, category, description, quantity, min_stock, price, req.params.id]
  );
  if (!rows[0]) throw new HttpError(404, 'Produto não encontrado');
  res.json(rows[0]);
}));

router.delete('/:id', wrap(async (req, res) => {
  const { rowCount } = await db.query('DELETE FROM products WHERE id = $1', [req.params.id]);
  if (!rowCount) throw new HttpError(404, 'Produto não encontrado');
  res.status(204).send();
}));

module.exports = router;
