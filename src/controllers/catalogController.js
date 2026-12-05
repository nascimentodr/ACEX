function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsedDate = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === value;
}

export function createCatalogController(catalogModel) {
  return {


    async specialties(req, res, next) {
      try {
        //solicita as especialidades ao model
        res.json(await catalogModel.findSpecialties());
      } catch (error) {
        next(error);
      }
    },

    async doctors(req, res, next) {
      //
      const specialtyId = Number(req.query.specialtyId);
      if (!Number.isInteger(specialtyId) || specialtyId < 1) {
        return res.status(400).json({ error: 'Selecione uma especialidade valida.' });
      }

      try {
        //pede os dados dos médicos para o model
        res.json(await catalogModel.findDoctorsBySpecialty(specialtyId));
      } catch (error) {
        next(error);
      }
    },

    async availability(req, res, next) {
      const doctorId = Number(req.query.doctorId);
      const { date } = req.query;
      if (!Number.isInteger(doctorId) || doctorId < 1 || !isValidDate(date)) {
        return res.status(400).json({ error: 'Medico ou data invalida.' });
      }

      try {
        res.set('Cache-Control', 'no-store');
        res.json(await catalogModel.findAvailableTimes(doctorId, date));
      } catch (error) {
        next(error);
      }
    },
  };
}
