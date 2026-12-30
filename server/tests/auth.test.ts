import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app';
import { User } from '../src/models/User';

const app = createApp();

describe('Authentication & RBAC API', () => {
  it('registers a student account and returns JWT without passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Maya Lin',
      email: 'maya.lin@university.edu',
      password: 'Password123',
      role: 'STUDENT',
      studentId: 'STU-2025-888',
      institution: 'MIT Demo',
      department: 'Computer Science',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe('maya.lin@university.edu');
    expect(res.body.data.user.role).toBe('STUDENT');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it('prevents public privilege escalation by rejecting ADMIN role on /register', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Sneaky User',
      email: 'sneaky@university.edu',
      password: 'Password123',
      role: 'ADMIN',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('authenticates existing users and enforces protected route authorization', async () => {
    const passwordHash = await bcrypt.hash('AdminPass123', 4);
    await User.create({
      fullName: 'Registrar Admin',
      email: 'admin@university.edu',
      passwordHash,
      role: 'ADMIN',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'admin@university.edu',
      password: 'AdminPass123',
    });

    expect(loginRes.status).toBe(200);
    const adminToken = loginRes.body.data.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.role).toBe('ADMIN');

    const unauthRes = await request(app).get('/api/admin/analytics');
    expect(unauthRes.status).toBe(401);
  });

  it('blocks non-admin users from accessing admin endpoints', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      fullName: 'Verifier User',
      email: 'verifier@company.com',
      password: 'Password123',
      role: 'VERIFIER',
    });

    const verifierToken = reg.body.data.token;
    const adminRes = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${verifierToken}`);

    expect(adminRes.status).toBe(403);
    expect(adminRes.body.code).toBe('FORBIDDEN');
  });
});
