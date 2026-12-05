export function createAppointmentModel(pool) {
  return {
    async create({ user, doctorId, date, time }) {
      const result = await pool.query(
        `INSERT INTO appointments
           (user_id, doctor_id, patient_name, patient_cpf, patient_phone,
            appointment_date, appointment_time)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, to_char(appointment_date, 'YYYY-MM-DD') AS date,
                   to_char(appointment_time, 'HH24:MI') AS time,
                   status`,
        [user.id, doctorId, user.fullName, user.cpf, user.phone, date, time]
      );
      return result.rows[0];
    },

    async findByUserId(userId) {
      const result = await pool.query(
        `SELECT a.id,
                to_char(a.appointment_date, 'YYYY-MM-DD') AS date,
                to_char(a.appointment_time, 'HH24:MI') AS time,
                a.status,
                d.name AS "doctorName",
                s.name AS "specialtyName"
         FROM appointments a
         JOIN doctors d ON d.id = a.doctor_id
         JOIN specialties s ON s.id = d.specialty_id
         WHERE a.user_id = $1
         ORDER BY a.appointment_date DESC, a.appointment_time DESC`,
        [userId]
      );
      return result.rows;
    },

    async findAll() {
      const result = await pool.query(
        `SELECT a.id,
                COALESCE(account.full_name, a.patient_name) AS "patientName",
                COALESCE(account.cpf, a.patient_cpf) AS "patientCpf",
                COALESCE(account.phone, a.patient_phone) AS "patientPhone",
                to_char(a.appointment_date, 'YYYY-MM-DD') AS date,
                to_char(a.appointment_time, 'HH24:MI') AS time,
                a.status,
                d.name AS "doctorName",
                s.name AS "specialtyName"
         FROM appointments a
         JOIN doctors d ON d.id = a.doctor_id
         JOIN specialties s ON s.id = d.specialty_id
         LEFT JOIN users account ON account.id = a.user_id
         ORDER BY a.appointment_date DESC, a.appointment_time DESC`
      );
      return result.rows;
    },

    async cancel({ appointmentId, user, isAdmin }) {
      const result = await pool.query(
        `UPDATE appointments
         SET status = 'cancelled'
         WHERE id = $1
           AND status = 'scheduled'
           AND ($2::boolean OR user_id = $3)
         RETURNING id, status`,
        [appointmentId, isAdmin, user.id]
      );
      return result.rows[0] ?? null;
    },
  };
}