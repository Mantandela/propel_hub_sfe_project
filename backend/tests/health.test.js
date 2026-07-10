const request = require('supertest');
const app = require('../app');

describe('GET /api/health', () => {
  it('returns a 200 status with a success message', async () => {
    const res = await request(app).get('/api/health');

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('Success');
  });
});