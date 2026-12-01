const router = require('express').Router();
const db = require('../db');
const { HttpError, wrap } = require('../utils');

router.get('/', wrap(async (req, res) => {
  const params = [];
  let sql = `SELECT m.*, p.name AS product_name FROM movements m
             JOIN products p ON p.id = m.product_id`;
  if (req.query.product_id) { params.push(req.query.product_id); sql += ' WHERE m.product_id = $1'; }
  sql += ' ORDER BY m.created_at DESC, m.id DESC';
  const { rows } = await db.query(sql, params);
  res.json(rows);
}));

router.post('/', wrap(async (req, res) => {
  const { product_id, type, quantity, responsible = null, note = null } = req.body;
  if (!product_id) throw new HttpError(400, 'product_id é obrigatório');
  if (!['ENTRADA', 'SAIDA'].includes(type)) throw new HttpError(400, "type deve ser 'ENTRADA' ou 'SAIDA'");
  if (!Number.isInteger(quantity) || quantity <= 0) throw new HttpError(400, 'quantity deve ser inteiro > 0');

  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query('SELECT quantity FROM products WHERE id = $1 FOR UPDATE', [product_id]);
    if (!rows[0]) throw new HttpError(404, 'Produto não encontrado');
    if (type === 'SAIDA' && rows[0].quantity < quantity) throw new HttpError(400, 'Estoque insuficiente');

    const delta = type === 'ENTRADA' ? quantity : -quantity;
    await client.query('UPDATE products SET quantity = quantity + $1 WHERE id = $2', [delta, product_id]);
    const mov = await client.query(
      'INSERT INTO movements (product_id, type, quantity, responsible, note) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [product_id, type, quantity, responsible, note]
    );
    await client.query('COMMIT');
    res.status(201).json(mov.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}));

module.exports = router;
