import { expect } from 'chai';
import type { Express } from 'express';
import request from 'supertest';
import { createApp } from '../../src/app';
import { InMemoryNoteRepository, InMemoryUserRepository, silentLogger, TEST_JWT_SECRET } from '../helpers/fakes';

function buildApp(authRateLimit = 100): Express {
  return createApp({
    userRepository: new InMemoryUserRepository(),
    noteRepository: new InMemoryNoteRepository(),
    logger: silentLogger,
    jwtSecret: TEST_JWT_SECRET,
    jwtExpiresIn: '1h',
    corsOrigins: ['http://localhost:5173'],
    secureCookies: false,
    saltRounds: 4,
    authRateLimit,
  });
}

async function signedInAgent(app: Express, email = 'kinza@example.com'): Promise<request.Agent> {
  const agent = request.agent(app);
  await agent.post('/api/auth/signup').send({ name: 'Kinza', email, password: 'secret123' }).expect(201);
  return agent;
}

describe('HTTP API (controllers + routes + middleware)', () => {
  let app: Express;

  beforeEach(() => {
    app = buildApp();
  });

  describe('auth', () => {
    it('signs up, sets an httpOnly cookie and never returns the password hash', async () => {
      const res = await request(app)
        .post('/api/auth/signup')
        .send({ name: 'Kinza', email: 'kinza@example.com', password: 'secret123' })
        .expect(201);

      expect(res.body.user).to.include({ name: 'Kinza', email: 'kinza@example.com' });
      expect(res.body.user).to.not.have.property('passwordHash');
      const cookie = String(res.headers['set-cookie']);
      expect(cookie).to.match(/notes_token=/).and.match(/HttpOnly/i);
    });

    it('returns 400 with field details for invalid signup data', async () => {
      const res = await request(app)
        .post('/api/auth/signup')
        .send({ name: '', email: 'not-an-email', password: 'short' })
        .expect(400);

      expect(res.body.error.code).to.equal('VALIDATION_ERROR');
      const fields = (res.body.error.details as Array<{ field: string }>).map((d) => d.field);
      expect(fields).to.include.members(['name', 'email', 'password']);
    });

    it('returns 409 when the email is taken', async () => {
      await signedInAgent(app);
      await request(app)
        .post('/api/auth/signup')
        .send({ name: 'Other', email: 'kinza@example.com', password: 'secret123' })
        .expect(409);
    });

    it('logs in, returns the profile from /me, and logs out', async () => {
      await signedInAgent(app);
      const agent = request.agent(app);

      await agent.post('/api/auth/login').send({ email: 'kinza@example.com', password: 'wrongpass1' }).expect(401);
      await agent.post('/api/auth/login').send({ email: 'kinza@example.com', password: 'secret123' }).expect(200);

      const me = await agent.get('/api/auth/me').expect(200);
      expect(me.body.user.email).to.equal('kinza@example.com');

      await agent.post('/api/auth/logout').expect(204);
      await agent.get('/api/auth/me').expect(401);
    });

    it('rejects requests with a tampered token', async () => {
      await request(app).get('/api/auth/me').set('Cookie', 'notes_token=abc.def.ghi').expect(401);
    });

    it('ignores a forged X-Forwarded-For header when rate limiting', async () => {
      const limited = buildApp(2);
      const attempt = (ip: string): request.Test =>
        request(limited)
          .post('/api/auth/login')
          .set('X-Forwarded-For', ip)
          .send({ email: 'a@example.com', password: 'x' });
      await attempt('203.0.113.1').expect(401);
      await attempt('203.0.113.2').expect(401);
      await attempt('203.0.113.3').expect(429);
    });

    it('rate-limits repeated login attempts', async () => {
      const limited = buildApp(2);
      const attempt = (): request.Test =>
        request(limited).post('/api/auth/login').send({ email: 'a@example.com', password: 'x' });
      await attempt().expect(401);
      await attempt().expect(401);
      const res = await attempt().expect(429);
      expect(res.body.error.code).to.equal('TOO_MANY_REQUESTS');
    });
  });

  describe('notes', () => {
    it('requires authentication', async () => {
      const res = await request(app).get('/api/notes').expect(401);
      expect(res.body.error.code).to.equal('UNAUTHORIZED');
    });

    it('supports the full create, read, update, delete flow', async () => {
      const agent = await signedInAgent(app);

      const created = await agent
        .post('/api/notes')
        .send({ title: 'First note', content: '<p>Hello <strong>world</strong></p>' })
        .expect(201);
      const id = created.body.note.id as number;

      const list = await agent.get('/api/notes').expect(200);
      expect(list.body.notes).to.have.length(1);

      const fetched = await agent.get(`/api/notes/${id}`).expect(200);
      expect(fetched.body.note.content).to.equal('<p>Hello <strong>world</strong></p>');

      const updated = await agent.put(`/api/notes/${id}`).send({ title: 'Renamed', content: '<p>Bye</p>' }).expect(200);
      expect(updated.body.note.title).to.equal('Renamed');

      await agent.delete(`/api/notes/${id}`).expect(204);
      await agent.get(`/api/notes/${id}`).expect(404);
    });

    it('filters notes with the search query', async () => {
      const agent = await signedInAgent(app);
      await agent.post('/api/notes').send({ title: 'Groceries', content: '<p>milk</p>' }).expect(201);
      await agent.post('/api/notes').send({ title: 'Work', content: '<p>deadline</p>' }).expect(201);

      const res = await agent.get('/api/notes').query({ search: 'milk' }).expect(200);
      expect((res.body.notes as Array<{ title: string }>).map((n) => n.title)).to.deep.equal(['Groceries']);
    });

    it('does not let one user see or change another user\'s note', async () => {
      const owner = await signedInAgent(app, 'owner@example.com');
      const intruder = await signedInAgent(app, 'intruder@example.com');
      const created = await owner.post('/api/notes').send({ title: 'Secret', content: '' }).expect(201);
      const id = created.body.note.id as number;

      await intruder.get(`/api/notes/${id}`).expect(404);
      await intruder.put(`/api/notes/${id}`).send({ title: 'Hacked', content: '' }).expect(404);
      await intruder.delete(`/api/notes/${id}`).expect(404);
      const intruderList = await intruder.get('/api/notes').expect(200);
      expect(intruderList.body.notes).to.have.length(0);
    });

    it('validates note ids and bodies', async () => {
      const agent = await signedInAgent(app);
      await agent.get('/api/notes/abc').expect(400);
      const res = await agent.post('/api/notes').send({ title: '   ', content: '' }).expect(400);
      expect(res.body.error.message).to.equal('Title is required');
    });

    it('returns 400 for malformed JSON', async () => {
      const agent = await signedInAgent(app);
      await agent.post('/api/notes').set('Content-Type', 'application/json').send('{"title":').expect(400);
    });
  });

  it('returns a JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist').expect(404);
    expect(res.body.error.code).to.equal('NOT_FOUND');
  });

  it('responds to the health check and sets a request id', async () => {
    const res = await request(app).get('/api/health').expect(200);
    expect(res.headers['x-request-id']).to.be.a('string');
  });
});
