const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/products', require('./routes/products'));
app.use('/movements', require('./routes/movements'));
app.use('/dashboard', require('./routes/dashboard'));
app.use('/reports', require('./routes/reports'));

app.use((req, res) => res.status(404).json({ error: 'Rota não encontrada' }));
app.use((err, req, res, next) => {
  const status = err.status || (err.code === '23503' ? 400 : 500);
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Erro interno do servidor' : err.message });
});

module.exports = app;
