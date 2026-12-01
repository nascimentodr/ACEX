import express from 'express';
import pool from '../db.js';

const router = express.Router();
const timeSlots = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];

function normalizeCpf(value) {
  return typeof value === 'string' ? value.replace(/\D/g, '') : '';
}

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsedDate = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === value;
}

router.get('/availability', async (req, res, next) => {
  const doctorId = Number(req.query.doctorId);
  const { date } = req.query;

  if (!Number.isInteger(doctorId) || doctorId < 1 || !isValidDate(date)) {
    return res.status(400).json({ error: 'Medico ou data invalida.' });
  }

  try {
    const result = await pool.query(
      `SELECT to_char(appointment_time, 'HH24:MI') AS time
       FROM appointments
       WHERE doctor_id = $1
         AND appointment_date = $2
         AND status = 'scheduled'`,
      [doctorId, date]
    );
    const bookedSlots = new Set(result.rows.map((row) => row.time));
    res.set('Cache-Control', 'no-store');
    res.json(timeSlots.filter((slot) => !bookedSlots.has(slot)));
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  const {
    patientName,
    patientCpf,
    patientPhone,
    doctorId,
    date,
    time,
  } = req.body;
  const cpf = normalizeCpf(patientCpf);
  const parsedDoctorId = Number(doctorId);

  if (typeof patientName !== 'string' || patientName.trim().length < 2) {
    return res.status(400).json({ error: 'Informe o nome do paciente.' });
  }
  if (cpf.length !== 11) {
    return res.status(400).json({ error: 'Informe um CPF com 11 digitos.' });
  }
  if (typeof patientPhone !== 'string' || patientPhone.trim().length < 8) {
    return res.status(400).json({ error: 'Informe um telefone valido.' });
  }
  if (!Number.isInteger(parsedDoctorId) || parsedDoctorId < 1 ||
      !isValidDate(date) || !timeSlots.includes(time)) {
    return res.status(400).json({ error: 'Medico, data ou horario invalido.' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO appointments
         (doctor_id, patient_name, patient_cpf, patient_phone, appointment_date, appointment_time)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, patient_name AS "patientName",
                 appointment_date AS date,
                 to_char(appointment_time, 'HH24:MI') AS time,
                 status`,
      [parsedDoctorId, patientName.trim(), cpf, patientPhone.trim(), date, time]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Esse horario acabou de ser reservado. Escolha outro.' });
    }
    if (error.code === '23503') {
      return res.status(400).json({ error: 'O medico selecionado nao existe.' });
    }
    next(error);
  }
});

router.get('/', async (req, res, next) => {
  const cpf = normalizeCpf(req.query.cpf);
  if (cpf.length !== 11) {
    return res.status(400).json({ error: 'Informe um CPF com 11 digitos.' });
  }

  try {
    const result = await pool.query(
      `SELECT a.id,
              a.patient_name AS "patientName",
              a.patient_phone AS "patientPhone",
              a.appointment_date AS date,
              to_char(a.appointment_time, 'HH24:MI') AS time,
              a.status,
              d.name AS "doctorName",
              s.name AS "specialtyName"
       FROM appointments a
       JOIN doctors d ON d.id = a.doctor_id
       JOIN specialties s ON s.id = d.specialty_id
       WHERE a.patient_cpf = $1
       ORDER BY a.appointment_date DESC, a.appointment_time DESC`,
      [cpf]
    );
    res.set('Cache-Control', 'no-store');
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/cancel', async (req, res, next) => {
  const appointmentId = Number(req.params.id);
  const cpf = normalizeCpf(req.body.patientCpf);
  if (!Number.isInteger(appointmentId) || appointmentId < 1 || cpf.length !== 11) {
    return res.status(400).json({ error: 'Agendamento ou CPF invalido.' });
  }

  try {
    const result = await pool.query(
      `UPDATE appointments
       SET status = 'cancelled'
       WHERE id = $1 AND patient_cpf = $2 AND status = 'scheduled'
       RETURNING id, status`,
      [appointmentId, cpf]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Agendamento ativo nao encontrado para este CPF.' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

export default router;
