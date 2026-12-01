const ok = d => ({ 200: { description: d } });
const body = props => ({ required: true, content: { 'application/json': { schema: { type: 'object', properties: props } } } });
const qp = l => l.map(n => ({ name: n, in: 'query', schema: { type: 'string' } }));
const P = { nome: { type: 'string' }, categoria: { type: 'string' }, descricao: { type: 'string' }, quantidade: { type: 'integer' }, estoque_minimo: { type: 'integer' }, preco: { type: 'number' } };
const id = [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }];
module.exports = {
  openapi: '3.0.3', info: { title: 'SmartStock API', version: '1.0.0', description: 'API REST de gestão de estoque' },
  paths: {
    '/api/auth/login': { post: { tags: ['Auth'], summary: 'Login demonstrativo', requestBody: body({ email: { type: 'string' }, senha: { type: 'string' } }), responses: { ...ok('Autenticado'), 401: { description: 'Credenciais inválidas' } } } },
    '/api/produtos': {
      get: { tags: ['Produtos'], summary: 'Listar e pesquisar produtos', parameters: qp(['q', 'categoria', 'page', 'limit']), responses: ok('Lista paginada') },
      post: { tags: ['Produtos'], summary: 'Cadastrar produto', requestBody: body(P), responses: { 201: { description: 'Criado' }, 400: { description: 'Dados inválidos' } } } },
    '/api/produtos/categorias': { get: { tags: ['Produtos'], summary: 'Listar categorias', responses: ok('Categorias') } },
    '/api/produtos/{id}': {
      get: { tags: ['Produtos'], summary: 'Obter produto', parameters: id, responses: { ...ok('Produto'), 404: { description: 'Não encontrado' } } },
      put: { tags: ['Produtos'], summary: 'Atualizar produto (o saldo só muda por movimentação)', parameters: id, requestBody: body(P), responses: ok('Atualizado') },
      delete: { tags: ['Produtos'], summary: 'Excluir produto', parameters: id, responses: { 204: { description: 'Excluído' } } } },
    '/api/movimentacoes': {
      get: { tags: ['Movimentações'], summary: 'Histórico de movimentações', parameters: qp(['tipo', 'produto_id', 'limit']), responses: ok('Histórico') },
      post: { tags: ['Movimentações'], summary: 'Registrar entrada ou saída e atualizar o saldo', requestBody: body({ produto_id: { type: 'integer' }, tipo: { type: 'string', enum: ['ENTRADA', 'SAIDA'] }, quantidade: { type: 'integer' }, observacao: { type: 'string' } }), responses: { 201: { description: 'Registrada' }, 409: { description: 'Saldo insuficiente' } } } },
    '/api/dashboard': { get: { tags: ['Dashboard'], summary: 'Indicadores do painel', responses: ok('Indicadores') } },
    '/api/relatorios/resumo': { get: { tags: ['Relatórios'], summary: 'Resumo por categoria', responses: ok('Resumo') } },
    '/api/ia/perguntar': { post: { tags: ['IA'], summary: 'Pergunta em linguagem natural (N8N ou modo local)', requestBody: body({ pergunta: { type: 'string' } }), responses: ok('Resposta') } }
  }
};
