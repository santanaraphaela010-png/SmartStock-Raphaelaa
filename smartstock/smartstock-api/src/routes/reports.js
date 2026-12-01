const router = require('express').Router();
const db = require('../db');
const { wrap } = require('../utils');

router.get('/', wrap(async (req, res) => {
  const { from, to } = req.query;
  const params = [];
  let where = '1=1';
  if (from) { params.push(from); where += ` AND created_at >= $${params.length}`; }
  if (to)   { params.push(to);   where += ` AND created_at < ($${params.length}::date + 1)`; }

  const mov = await db.query(
    `SELECT COUNT(*) FILTER (WHERE type='ENTRADA')::int AS entries,
            COUNT(*) FILTER (WHERE type='SAIDA')::int   AS exits
     FROM movements WHERE ${where}`, params
  );
  const stock = await db.query('SELECT COALESCE(SUM(quantity),0)::int AS balance FROM products');
  const byCat = await db.query(
    'SELECT category, COALESCE(SUM(quantity),0)::int AS items FROM products GROUP BY category ORDER BY items DESC'
  );
  res.json({ ...mov.rows[0], ...stock.rows[0], by_category: byCat.rows });
}));

module.exports = router;
