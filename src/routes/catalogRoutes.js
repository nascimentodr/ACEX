import express from 'express';

export function createCatalogRouter(catalogController) {
  const router = express.Router();
  router.get('/specialties', catalogController.specialties);    
  router.get('/doctors', catalogController.doctors);
  router.get('/availability', catalogController.availability);
  return router;
}
