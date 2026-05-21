import request from 'supertest';
import app from '../src/app';
import path from 'path';
import fs from 'fs';

// Set up test database path - __dirname in tests/ is backend/tests/
// Go up 2 levels (backend/, medical-adventure-map/) then into data/
const TEST_DB_PATH = path.resolve(__dirname, '../../data/queue.db');

describe('API Integration Tests', () => {
  beforeAll(async () => {
    // Verify database exists
    if (!fs.existsSync(TEST_DB_PATH)) {
      throw new Error(`Test database not found at ${TEST_DB_PATH}`);
    }
  });

  describe('GET /api/departments', () => {
    it('should return department list', async () => {
      const response = await request(app)
        .get('/api/departments')
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      if (response.body.data.length > 0) {
        expect(response.body.data[0]).toHaveProperty('id');
        expect(response.body.data[0]).toHaveProperty('name');
        expect(response.body.data[0]).toHaveProperty('code');
      }
    });
  });

  describe('GET /api/queue/:deptId', () => {
    it('should return queue for valid department', async () => {
      const response = await request(app)
        .get('/api/queue/1')
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('department_id');
      expect(response.body.data).toHaveProperty('queue_positions');
      expect(Array.isArray(response.body.data.queue_positions)).toBe(true);
    });

    it('should return 400 for invalid department id', async () => {
      const response = await request(app)
        .get('/api/queue/invalid')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invalid department ID');
    });
  });

  describe('POST /api/checkin', () => {
    it('should check in a patient', async () => {
      const testPatientId = `TEST_PATIENT_${Date.now()}`;
      const response = await request(app)
        .post('/api/checkin')
        .send({ patientId: testPatientId, deptId: 1 })
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('queue_id');
      expect(response.body.data).toHaveProperty('patient_id', testPatientId);
      expect(response.body.data).toHaveProperty('department_id', 1);
      expect(response.body.data).toHaveProperty('position');

      // Cleanup - checkout
      await request(app)
        .post('/api/checkout')
        .send({ patientId: testPatientId, deptId: 1 });
    });

    it('should return 409 if patient already in queue', async () => {
      const testPatientId = `TEST_DUPLICATE_${Date.now()}`;

      // First checkin
      await request(app)
        .post('/api/checkin')
        .send({ patientId: testPatientId, deptId: 2 })
        .expect(200);

      // Second checkin should fail
      const response = await request(app)
        .post('/api/checkin')
        .send({ patientId: testPatientId, deptId: 2 })
        .expect(409);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Patient already in queue');

      // Cleanup
      await request(app)
        .post('/api/checkout')
        .send({ patientId: testPatientId, deptId: 2 });
    });

    it('should return 400 if missing required parameters', async () => {
      const response = await request(app)
        .post('/api/checkin')
        .send({ patientId: 'TEST' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Missing required parameters');
    });
  });

  describe('POST /api/checkout', () => {
    it('should check out a patient', async () => {
      const testPatientId = `TEST_CHECKOUT_${Date.now()}`;

      // First checkin
      await request(app)
        .post('/api/checkin')
        .send({ patientId: testPatientId, deptId: 3 })
        .expect(200);

      // Then checkout
      const response = await request(app)
        .post('/api/checkout')
        .send({ patientId: testPatientId, deptId: 3 })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('patient_id', testPatientId);
      expect(response.body.data).toHaveProperty('department_id', 3);
    });

    it('should return 400 if missing required parameters', async () => {
      const response = await request(app)
        .post('/api/checkout')
        .send({ patientId: 'TEST' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Missing required parameters');
    });
  });

  describe('GET /api/waittime/:deptId', () => {
    it('should return wait time estimate', async () => {
      const response = await request(app)
        .get('/api/waittime/1')
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('department_id', 1);
      expect(response.body.data).toHaveProperty('department_name');
      expect(response.body.data).toHaveProperty('queue_count');
      expect(response.body.data).toHaveProperty('avg_minutes_per_patient');
      expect(response.body.data).toHaveProperty('estimated_wait_minutes');
      expect(response.body.data).toHaveProperty('estimated_wait_formatted');
    });

    it('should return 400 for invalid department id', async () => {
      const response = await request(app)
        .get('/api/waittime/invalid')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invalid department ID');
    });
  });

  describe('GET /api/patient/:patientId', () => {
    it('should return patient appointments and queue positions', async () => {
      const testPatientId = 'P001'; // Use existing patient from mock data

      const response = await request(app)
        .get(`/api/patient/${testPatientId}`)
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('patient_id', testPatientId);
      expect(response.body.data).toHaveProperty('appointments');
      expect(Array.isArray(response.body.data.appointments)).toBe(true);
      expect(response.body.data).toHaveProperty('queue_positions');
    });

    it('should return empty appointments for unknown patient', async () => {
      const response = await request(app)
        .get('/api/patient/UNKNOWN_PATIENT_12345')
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.appointments).toEqual([]);
    });
  });

  describe('Health Check', () => {
    it('GET /health should return ok status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body.status).toBe('ok');
      expect(response.body).toHaveProperty('timestamp');
    });
  });

  describe('404 Handler', () => {
    it('should return 404 for unknown routes', async () => {
      const response = await request(app)
        .get('/api/unknown/route')
        .expect(404);

      expect(response.body.error).toBe('NOT_FOUND');
    });
  });
});