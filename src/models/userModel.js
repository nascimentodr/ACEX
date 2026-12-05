export function createUserModel(pool) {
  return {
    async createPatient({ fullName, cpf, phone, passwordHash }) {
      const result = await pool.query(
        `INSERT INTO users (full_name, cpf, phone, password_hash)
         VALUES ($1, $2, $3, $4)
         RETURNING id, full_name AS "fullName", cpf, phone, role`,
        [fullName, cpf, phone, passwordHash]
      );
      return result.rows[0];
    },

    async findByCpf(cpf) {
      const result = await pool.query(
        `SELECT id, full_name AS "fullName", cpf, phone,
                password_hash AS "passwordHash", role
         FROM users
         WHERE cpf = $1`,
        [cpf]
      );
      return result.rows[0] ?? null;
    },

    async findById(id) {
      const result = await pool.query(
        `SELECT id, full_name AS "fullName", cpf, phone, role
         FROM users
         WHERE id = $1`,
        [id]
      );
      return result.rows[0] ?? null;
    },
  };
}
