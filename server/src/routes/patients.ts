import { Router } from 'express';
import type { DatabaseLike } from '../db/types.js';
import { z } from 'zod';
import type { EnvConfig } from '../config/env.js';
import { type FetchLike, generateCopilotGuidance } from '../services/aiCopilot.js';
import {
  assignResourceToPatient,
  getPatientById,
  listPatients,
  overrideTriage,
  registerPatient
} from '../services/commandService.js';
import type { SseHub } from '../services/sseHub.js';
import type { EsiLevel } from '../types/domain.js';
import { parseWithSchema } from './validation.js';

const esiQuerySchema = z.object({
  esi: z.coerce.number().int().min(1).max(5).optional()
});

const registerPatientSchema = z.object({
  name: z.string().trim().min(2).max(80),
  age: z.coerce.number().int().min(0).max(120),
  sex: z.enum(['F', 'M', 'X']),
  arrivalMode: z.enum(['Ambulance', 'Walk-in', 'Air Ambulance', 'Transfer']),
  chiefComplaint: z.string().trim().min(3).max(400),
  vitals: z.object({
    hr: z.coerce.number().int().min(20).max(260),
    bpSystolic: z.coerce.number().int().min(40).max(300),
    bpDiastolic: z.coerce.number().int().min(20).max(200),
    spo2: z.coerce.number().int().min(40).max(100),
    respRate: z.coerce.number().int().min(4).max(70),
    tempC: z.coerce.number().min(30).max(44)
  })
});

const overrideTriageSchema = z
  .object({
    esiLevel: z.coerce.number().int().min(1).max(5).optional(),
    status: z.enum(['Waiting', 'In Treatment', 'Pending Bed', 'Discharged']).optional(),
    overrideReason: z.string().trim().min(3).max(300),
    actor: z.string().trim().min(2).max(80).optional()
  })
  .refine((data) => data.esiLevel !== undefined || data.status !== undefined, {
    message: 'Provide at least esiLevel or status when updating triage.'
  });

const assignResourceSchema = z.object({
  resourceId: z.string().trim().min(1).max(64),
  locationLabel: z.string().trim().min(2).max(80).optional()
});

export function createPatientsRouter(
  db: DatabaseLike,
  sseHub: SseHub,
  config: EnvConfig,
  fetchFn?: FetchLike
): Router {
  const router = Router();

  router.get('/', (req, res) => {
    const { esi } = parseWithSchema(esiQuerySchema, req.query);
    const patients = listPatients(db, esi as EsiLevel | undefined);
    res.json({ patients, count: patients.length });
  });

  router.get('/:id', (req, res) => {
    const patient = getPatientById(db, req.params.id);
    res.json({ patient });
  });

  router.post('/', (req, res) => {
    const input = parseWithSchema(registerPatientSchema, req.body);
    const result = registerPatient(db, sseHub, input);
    res.status(201).json(result);
  });

  router.post('/:id/copilot', async (req, res, next) => {
    try {
      const patient = getPatientById(db, req.params.id);
      const guidance = await generateCopilotGuidance(patient, config, fetchFn);
      res.json({ guidance });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id/triage', (req, res) => {
    const input = parseWithSchema(overrideTriageSchema, req.body);
    const patient = overrideTriage(db, sseHub, req.params.id, {
      ...input,
      esiLevel: input.esiLevel as EsiLevel | undefined
    });
    res.json({ patient });
  });

  router.post('/:id/assign', (req, res) => {
    const input = parseWithSchema(assignResourceSchema, req.body);
    const result = assignResourceToPatient(
      db,
      sseHub,
      req.params.id,
      input.resourceId,
      input.locationLabel
    );
    res.json(result);
  });

  return router;
}
