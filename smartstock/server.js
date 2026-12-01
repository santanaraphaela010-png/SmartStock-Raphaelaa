require('dotenv').config();
const express = require('express'), cors = require('cors'), swaggerUi = require('swagger-ui-express');
const app = express();
app.use(cors(), express.json());
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(require('./src/swagger')));
app.use('/api', require('./src/routes'));
app.use('/api', (req, res) => res.status(404).json({ erro: 'Rota não encontrada' }));
app.use(express.static('public'));
app.use((err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ erro: err.message });
  console.error(err); res.status(500).json({ erro: 'Erro interno do servidor' });
});
app.listen(process.env.PORT || 3000, () => console.log(`SmartStock em http://localhost:${process.env.PORT || 3000}  |  Swagger em /api-docs`));
