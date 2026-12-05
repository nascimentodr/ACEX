const timeSlots = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];

export function createCatalogModel(pool) {
  return {

    // solicita/recebe as especialidades do banco
    async findSpecialties() {
      const result = await pool.query(
        'SELECT id, name FROM specialties ORDER BY name'
      );
      return result.rows;
    },


    
    async findDoctorsBySpecialty(specialtyId) {
      // busca no banco e retorna os dados dos médicos por especialidade
      const result = await pool.query(
        `SELECT id, name
         FROM doctors
         WHERE specialty_id = $1
         ORDER BY name`,
        [specialtyId]
      );
      return result.rows;
    },

    //busca datas e  horários disponíveis no banco
    async findAvailableTimes(doctorId, date) {
      const result = await pool.query(
        `SELECT to_char(appointment_time, 'HH24:MI') AS time
         FROM appointments
         WHERE doctor_id = $1
           AND appointment_date = $2
           AND status = 'scheduled'`,
        [doctorId, date]
      );
      const bookedSlots = new Set(result.rows.map((row) => row.time));
      return timeSlots.filter((slot) => !bookedSlots.has(slot));
    },
  };
}
