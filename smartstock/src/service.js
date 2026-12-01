const db = require('./db');
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const sem = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function validarProduto(b, parcial = false) {
  const erros = [];
  if (!parcial || b.nome !== undefined) if (!String(b.nome || '').trim()) erros.push('nome é obrigatório');
  for (const k of ['quantidade', 'estoque_minimo', 'preco'])
    if (b[k] !== undefined && (isNaN(Number(b[k])) || Number(b[k]) < 0)) erros.push(`${k} deve ser um número maior ou igual a 0`);
  if (erros.length) throw new HttpError(400, erros.join('; '));
}

exports.listarProdutos = async ({ q = '', categoria = '', page = 1, limit = 50 }) => {
  page = Math.max(1, +page || 1); limit = Math.min(200, Math.max(1, +limit || 50));
  const w = `($1 = '' OR nome ILIKE $2 OR categoria ILIKE $2) AND ($3 = '' OR categoria = $3)`;
  const p = [q, `%${q}%`, categoria];
  const total = (await db.query(`SELECT COUNT(*)::int c FROM produtos WHERE ${w}`, p)).rows[0].c;
  const { rows } = await db.query(`SELECT * FROM produtos WHERE ${w} ORDER BY nome LIMIT ${limit} OFFSET ${(page - 1) * limit}`, p);
  return { data: rows, total, page, limit };
};
exports.categorias = async () => (await db.query('SELECT DISTINCT categoria FROM produtos ORDER BY 1')).rows.map(r => r.categoria);
exports.obterProduto = async id => {
  const r = await db.query('SELECT * FROM produtos WHERE id=$1', [id]);
  if (!r.rows[0]) throw new HttpError(404, 'Produto não encontrado');
  return r.rows[0];
};
exports.criarProduto = async b => {
  validarProduto(b);
  return (await db.query(`INSERT INTO produtos (nome,categoria,descricao,quantidade,estoque_minimo,preco) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [b.nome.trim(), b.categoria || 'Geral', b.descricao || null, b.quantidade || 0, b.estoque_minimo || 0, b.preco || 0])).rows[0];
};
exports.atualizarProduto = async (id, b) => {
  validarProduto(b, true);
  const r = await db.query(`UPDATE produtos SET nome=COALESCE($2,nome),categoria=COALESCE($3,categoria),descricao=COALESCE($4,descricao),
    estoque_minimo=COALESCE($5,estoque_minimo),preco=COALESCE($6,preco) WHERE id=$1 RETURNING *`,
    [id, b.nome?.trim() || null, b.categoria ?? null, b.descricao ?? null, b.estoque_minimo ?? null, b.preco ?? null]);
  if (!r.rows[0]) throw new HttpError(404, 'Produto não encontrado');
  return r.rows[0];
};
exports.excluirProduto = async id => {
  if (!(await db.query('DELETE FROM produtos WHERE id=$1', [id])).rowCount) throw new HttpError(404, 'Produto não encontrado');
};

exports.movimentar = async ({ produto_id, tipo, quantidade, observacao }) => {
  tipo = String(tipo || '').toUpperCase(); quantidade = parseInt(quantidade, 10);
  if (!['ENTRADA', 'SAIDA'].includes(tipo)) throw new HttpError(400, 'tipo deve ser ENTRADA ou SAIDA');
  if (!quantidade || quantidade <= 0) throw new HttpError(400, 'quantidade deve ser maior que 0');
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    const p = (await c.query('SELECT * FROM produtos WHERE id=$1 FOR UPDATE', [produto_id])).rows[0];
    if (!p) throw new HttpError(404, 'Produto não encontrado');
    const saldo = p.quantidade + (tipo === 'ENTRADA' ? quantidade : -quantidade);
    if (saldo < 0) throw new HttpError(409, `Saldo insuficiente: ${p.quantidade} un. em estoque`);
    await c.query('UPDATE produtos SET quantidade=$2 WHERE id=$1', [produto_id, saldo]);
    const m = (await c.query('INSERT INTO movimentacoes (produto_id,tipo,quantidade,observacao) VALUES ($1,$2,$3,$4) RETURNING *', [produto_id, tipo, quantidade, observacao || null])).rows[0];
    await c.query('COMMIT');
    return { ...m, saldo_atual: saldo };
  } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
};
exports.listarMovimentacoes = async ({ tipo = '', produto_id = '', limit = 100 }) =>
  (await db.query(`SELECT m.*, p.nome produto_nome FROM movimentacoes m JOIN produtos p ON p.id=m.produto_id
    WHERE ($1='' OR m.tipo=$1) AND ($2='' OR m.produto_id=NULLIF($2,'')::int) ORDER BY m.data DESC, m.id DESC LIMIT $3`,
    [String(tipo).toUpperCase(), String(produto_id), Math.min(500, +limit || 100)])).rows;

exports.dashboard = async () => {
  const t = (await db.query(`SELECT COUNT(*)::int total_produtos, COALESCE(SUM(quantidade),0)::int quantidade_total,
    COALESCE(SUM(quantidade*preco),0)::float valor_total FROM produtos`)).rows[0];
  return { ...t,
    produtos_estoque_baixo: (await db.query('SELECT * FROM produtos WHERE quantidade <= estoque_minimo ORDER BY (quantidade - estoque_minimo), nome')).rows,
    ultimas_movimentacoes: await exports.listarMovimentacoes({ limit: 6 }),
    por_categoria: (await db.query('SELECT categoria, SUM(quantidade)::int quantidade FROM produtos GROUP BY 1 ORDER BY 2 DESC')).rows };
};
exports.relatorio = async () => (await db.query(`SELECT categoria, COUNT(*)::int produtos, SUM(quantidade)::int quantidade,
  SUM(quantidade*preco)::float valor, (COUNT(*) FILTER (WHERE quantidade<=estoque_minimo))::int em_alerta FROM produtos GROUP BY 1 ORDER BY valor DESC`)).rows;

// IA (Atividade 9): usa o N8N se N8N_WEBHOOK_URL existir; senão responde localmente com dados reais do banco
exports.perguntarIA = async pergunta => {
  const q = String(pergunta || '').trim();
  if (!q) throw new HttpError(400, 'Envie uma pergunta');
  if (process.env.N8N_WEBHOOK_URL) {
    try {
      const r = await fetch(process.env.N8N_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pergunta: q }) });
      const j = await r.json(); return { origem: 'n8n', resposta: j.resposta || j.output || JSON.stringify(j) };
    } catch { /* cai para o modo local */ }
  }
  const n = sem(q), d = await exports.dashboard();
  const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const prod = (await db.query('SELECT * FROM produtos')).rows.find(p => sem(p.nome).split(' ').some(w => w.length > 3 && n.includes(w)));
  let resposta;
  if (prod) resposta = `${prod.nome}: ${prod.quantidade} un. em estoque (mínimo ${prod.estoque_minimo}), ${brl(+prod.preco)} cada.`;
  else if (/(baixo|minimo|repor|reposicao|acabando|alerta)/.test(n))
    resposta = d.produtos_estoque_baixo.length ? 'Precisam de reposição: ' + d.produtos_estoque_baixo.map(p => `${p.nome} (${p.quantidade}/${p.estoque_minimo})`).join('; ') + '.' : 'Nenhum produto está abaixo do estoque mínimo.';
  else if (/(valor|vale|patrimonio)/.test(n)) resposta = `O estoque vale ${brl(d.valor_total)} no total.`;
  else if (/(movimenta|ultim|historico|recente)/.test(n))
    resposta = d.ultimas_movimentacoes.length ? 'Últimas movimentações: ' + d.ultimas_movimentacoes.map(m => `${m.tipo === 'ENTRADA' ? '+' : '-'}${m.quantidade} ${m.produto_nome}`).join('; ') + '.' : 'Ainda não há movimentações.';
  else if (/(quantos|total|resumo|geral|produtos)/.test(n))
    resposta = `São ${d.total_produtos} produtos e ${d.quantidade_total} unidades em estoque, com ${d.produtos_estoque_baixo.length} em alerta.`;
  else resposta = 'Não entendi. Tente: "quais produtos estão com estoque baixo?", "qual o valor do estoque?" ou o nome de um produto.';
  return { origem: 'local', resposta };
};
exports.HttpError = HttpError;
