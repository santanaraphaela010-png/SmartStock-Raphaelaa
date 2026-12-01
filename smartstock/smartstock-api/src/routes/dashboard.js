const router = require('express').Router();
const db = require('../db');
const { wrap } = require('../utils');

router.get('/', wrap(async (req, res) => {
  const totals = await db.query(
    'SELECT COUNT(*)::int AS total_products, COALESCE(SUM(quantity),0)::int AS total_stock FROM products'
  );
  const month = await db.query(
    `SELECT
       COUNT(*) FILTER (WHERE type='ENTRADA')::int AS entries_month,
       COUNT(*) FILTER (WHERE type='SAIDA')::int   AS exits_month
     FROM movements WHERE date_trunc('month', created_at) = date_trunc('month', NOW())`
  );
  const low = await db.query('SELECT * FROM products WHERE quantity <= min_stock ORDER BY quantity ASC');
  const byCat = await db.query(
    'SELECT category, COALESCE(SUM(quantity),0)::int AS items FROM products GROUP BY category ORDER BY items DESC'
  );
  const last = await db.query(
    `SELECT m.*, p.name AS product_name FROM movements m
     JOIN products p ON p.id = m.product_id
     ORDER BY m.created_at DESC, m.id DESC LIMIT 5`
  );
  res.json({
    ...totals.rows[0], ...month.rows[0],
    low_stock_count: low.rows.length,
    low_stock_products: low.rows,
    by_category: byCat.rows,
    last_movements: last.rows
  });
}));

module.exports = router;
