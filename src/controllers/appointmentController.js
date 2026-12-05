const timeSlots = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsedDate = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === value;
}

export function createAppointmentController(appointmentModel) {
  return {
    async create(req, res, next) {
      const { doctorId, date, time } = req.body ?? {};
      const parsedDoctorId = Number(doctorId);
      if (!Number.isInteger(parsedDoctorId) || parsedDoctorId < 1 ||
          !isValidDate(date) || !timeSlots.includes(time)) {
        return res.status(400).json({ error: 'Medico, data ou horario invalido.' });
      }

      try {
        const appointment = await appointmentModel.create({
          user: req.user,
          doctorId: parsedDoctorId,
          date,
          time,
        });
        res.status(201).json(appointment);
      } catch (error) {
        if (error.code === '23505') {
          return res.status(409).json({ error: 'Esse horario acabou de ser reservado. Escolha outro.' });
        }
        if (error.code === '23503') {
          return res.status(400).json({ error: 'O medico selecionado nao existe.' });
        }
        next(error);
      }
    },

    async mine(req, res, next) {
      try {
        res.set('Cache-Control', 'no-store');
        res.json(await appointmentModel.findByUserId(req.user.id));
      } catch (error) {
        next(error);
      }
    },

    async all(req, res, next) {
      try {
        res.set('Cache-Control', 'no-store');
        res.json(await appointmentModel.findAll());
      } catch (error) {
        next(error);
      }
    },

    async cancel(req, res, next) {
      const appointmentId = Number(req.params.id);
      if (!Number.isInteger(appointmentId) || appointmentId < 1) {
        return res.status(400).json({ error: 'Agendamento invalido.' });
      }

      try {
        const appointment = await appointmentModel.cancel({
          appointmentId,
          user: req.user,
          isAdmin: req.user.role === 'admin',
        });
        if (!appointment) {
          return res.status(404).json({ error: 'Agendamento ativo nao encontrado para esta conta.' });
        }
        res.json(appointment);
      } catch (error) {
        next(error);
      }
    },
  };
}
