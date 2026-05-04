const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../index');

describe('Document API', () => {
  let token;
  let documentId;

  beforeAll(async () => {
    // Register a test user
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User'
      });
    token = res.body.token;
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  test('Create document', async () => {
    const res = await request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Test Document',
        content: 'Hello World'
      });
    
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Test Document');
    documentId = res.body._id;
  });

  test('Get all documents', async () => {
    const res = await request(app)
      .get('/api/documents')
      .set('Authorization', `Bearer ${token}`);
    
    expect(res.status).toBe(200);
    expect(res.body.owned).toBeDefined();
    expect(res.body.shared).toBeDefined();
  });
});