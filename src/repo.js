export function memoryRepo() {
  const items = [];
  return {
    async save(item) { items.push(item); },
    async list() { return [...items]; }
  };
}

export async function pgRepo(db) {
  await db.query(`CREATE TABLE IF NOT EXISTS appointments (
    id uuid PRIMARY KEY,
    name varchar(80) NOT NULL,
    service varchar(80) NOT NULL,
    date text NOT NULL,
    created_at timestamptz NOT NULL
  )`);
  return {
    async save({ id, name, service, date, createdAt }) {
      // Consulta parametrizada: evita injeção de SQL.
      await db.query(
        'INSERT INTO appointments (id, name, service, date, created_at) VALUES ($1, $2, $3, $4, $5)',
        [id, name, service, date, createdAt]);
    },
    async list() {
      // Limite de 100 itens: suficiente para a demonstração; produção exigiria paginação.
      const { rows } = await db.query(
        'SELECT id, name, service, date, created_at FROM appointments ORDER BY created_at LIMIT 100');
      return rows.map(({ created_at, ...r }) => ({ ...r, createdAt: new Date(created_at).toISOString() }));
    }
  };
}
