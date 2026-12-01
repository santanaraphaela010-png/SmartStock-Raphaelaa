require('dotenv').config();
const app = require('./app');
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`SmartStock API em http://localhost:${port} | Docs: http://localhost:${port}/api-docs`));
