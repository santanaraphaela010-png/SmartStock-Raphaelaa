const productBody = {
  type: 'object', required: ['name', 'category', 'price'],
  properties: {
    name: { type: 'string', example: 'Teclado' }, category: { type: 'string', example: 'Periféricos' },
    description: { type: 'string' }, quantity: { type: 'integer', example: 10 },
    min_stock: { type: 'integer', example: 3 }, price: { type: 'number', example: 99.9 }
  }
};
const json = (schema) => ({ content: { 'application/json': { schema } } });
const idParam = [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }];

module.exports = {
  openapi: '3.0.0',
  info: { title: 'SmartStock API', version: '1.0.0', description: 'API de controle de estoque' },
  paths: {
    '/products': {
      get: { tags: ['Produtos'], summary: 'Listar/pesquisar produtos',
        parameters: [{ name: 'search', in: 'query', schema: { type: 'string' } }, { name: 'category', in: 'query', schema: { type: 'string' } }],
        responses: { 200: { description: 'Lista de produtos' } } },
      post: { tags: ['Produtos'], summary: 'Cadastrar produto', requestBody: { required: true, ...json(productBody) },
        responses: { 201: { description: 'Criado' }, 400: { description: 'Dados inválidos' } } }
    },
    '/products/{id}': {
      get: { tags: ['Produtos'], summary: 'Buscar produto', parameters: idParam, responses: { 200: { description: 'OK' }, 404: { description: 'Não encontrado' } } },
      put: { tags: ['Produtos'], summary: 'Atualizar produto', parameters: idParam, requestBody: { required: true, ...json(productBody) },
        responses: { 200: { description: 'Atualizado' }, 404: { description: 'Não encontrado' } } },
      delete: { tags: ['Produtos'], summary: 'Excluir produto', parameters: idParam, responses: { 204: { description: 'Excluído' }, 404: { description: 'Não encontrado' } } }
    },
    '/movements': {
      get: { tags: ['Movimentações'], summary: 'Histórico de movimentações',
        parameters: [{ name: 'product_id', in: 'query', schema: { type: 'integer' } }], responses: { 200: { description: 'Lista' } } },
      post: { tags: ['Movimentações'], summary: 'Registrar entrada/saída (atualiza o estoque)',
        requestBody: { required: true, ...json({ type: 'object', required: ['product_id', 'type', 'quantity'],
          properties: { product_id: { type: 'integer', example: 1 }, type: { type: 'string', enum: ['ENTRADA', 'SAIDA'] },
            quantity: { type: 'integer', example: 5 }, responsible: { type: 'string', example: 'Maria' }, note: { type: 'string' } } }) },
        responses: { 201: { description: 'Registrada' }, 400: { description: 'Dados inválidos / estoque insuficiente' }, 404: { description: 'Produto não encontrado' } } }
    },
    '/reports': {
      get: { tags: ['Relatórios'], summary: 'Resumo de entradas, saídas, saldo e itens por categoria',
        parameters: [{ name: 'from', in: 'query', schema: { type: 'string', format: 'date' } }, { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } }],
        responses: { 200: { description: 'OK' } } }
    },
    '/dashboard': {
      get: { tags: ['Dashboard'], summary: 'Indicadores do dashboard', responses: { 200: { description: 'OK' } } }
    }
  }
};
