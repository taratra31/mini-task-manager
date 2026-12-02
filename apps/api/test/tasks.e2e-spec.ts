import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Task } from '@kanban/shared';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { configureApp } from '../src/setup-app.js';

const DATABASE_URL = 'file:./test.db';
const DATABASE_FILE = path.resolve(process.cwd(), 'prisma', 'test.db');
const PRISMA_CLI = path.resolve(
  process.cwd(),
  '..',
  '..',
  'node_modules',
  'prisma',
  'build',
  'index.js',
);
const MISSING_ID = '00000000-0000-4000-8000-000000000000';

describe('Tasks & Users (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let aliceId: string;

  const server = () => app.getHttpServer();

  async function createTask(payload: Record<string, unknown>): Promise<Task> {
    const response = await request(server()).post('/api/tasks').send(payload).expect(201);
    return response.body as Task;
  }

  beforeAll(async () => {
    for (const suffix of ['', '-journal', '-wal', '-shm']) {
      rmSync(`${DATABASE_FILE}${suffix}`, { force: true });
    }

    // Creates the dedicated test database from the committed migrations.
    execFileSync(process.execPath, [PRISMA_CLI, 'migrate', 'deploy'], {
      cwd: process.cwd(),
      env: { ...process.env, DATABASE_URL },
      stdio: 'pipe',
    });

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = configureApp(moduleRef.createNestApplication());
    await app.init();

    prisma = app.get(PrismaService);
    const alice = await prisma.user.create({
      data: { name: 'Alice Martin', email: 'alice@example.com' },
    });
    aliceId = alice.id;
    await prisma.user.create({ data: { name: 'Bob Durand', email: 'bob@example.com' } });
  });

  afterEach(async () => {
    await prisma.task.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/users returns the team members sorted by name', async () => {
    const response = await request(server()).get('/api/users').expect(200);

    expect(response.body).toHaveLength(2);
    expect(response.body.map((user: { name: string }) => user.name)).toEqual([
      'Alice Martin',
      'Bob Durand',
    ]);
  });

  it('POST /api/tasks trims the title and applies the defaults', async () => {
    const response = await request(server())
      .post('/api/tasks')
      .send({ title: '  First task  ' })
      .expect(201);

    expect(response.body).toMatchObject({
      title: 'First task',
      description: null,
      status: 'TODO',
      priority: 'MEDIUM',
      assigneeId: null,
      assignee: null,
    });
    expect(typeof response.body.createdAt).toBe('string');
    expect(typeof response.body.updatedAt).toBe('string');
  });

  it('POST /api/tasks rejects invalid payloads with a 400', async () => {
    await request(server()).post('/api/tasks').send({ title: '   ' }).expect(400);
    await request(server())
      .post('/api/tasks')
      .send({ title: 'Invalid status', status: 'BLOCKED' })
      .expect(400);
    await request(server())
      .post('/api/tasks')
      .send({ title: 'Unknown field', boardId: 'nope' })
      .expect(400);
    await request(server())
      .post('/api/tasks')
      .send({ title: 'Unknown assignee', assigneeId: MISSING_ID })
      .expect(400);
  });

  it('GET /api/tasks filters by status, assignee and title', async () => {
    await createTask({ title: 'API review', assigneeId: aliceId });
    await createTask({ title: 'Frontend review' });
    await createTask({ title: 'Ship release', status: 'DONE' });

    const byStatus = await request(server()).get('/api/tasks?status=DONE').expect(200);
    expect(byStatus.body).toHaveLength(1);
    expect(byStatus.body[0].title).toBe('Ship release');

    const byAssignee = await request(server()).get(`/api/tasks?assigneeId=${aliceId}`).expect(200);
    expect(byAssignee.body.map((task: Task) => task.title)).toEqual(['API review']);

    const bySearch = await request(server()).get('/api/tasks?search=review').expect(200);
    expect(bySearch.body).toHaveLength(2);

    const combined = await request(server())
      .get(`/api/tasks?status=TODO&assigneeId=${aliceId}&search=api`)
      .expect(200);
    expect(combined.body).toHaveLength(1);
    expect(combined.body[0].title).toBe('API review');
  });

  it('PATCH /api/tasks/:id changes the status and the assignment', async () => {
    const created = await createTask({ title: 'Move me', assigneeId: aliceId });
    expect(created.assignee?.name).toBe('Alice Martin');

    const moved = await request(server())
      .patch(`/api/tasks/${created.id}`)
      .send({ status: 'IN_PROGRESS' })
      .expect(200);
    expect(moved.body).toMatchObject({
      status: 'IN_PROGRESS',
      assigneeId: aliceId,
      title: 'Move me',
    });

    const unassigned = await request(server())
      .patch(`/api/tasks/${created.id}`)
      .send({ assigneeId: null })
      .expect(200);
    expect(unassigned.body.assigneeId).toBeNull();
    expect(unassigned.body.assignee).toBeNull();
  });

  it('reports 400 and 404 errors with the shared error body', async () => {
    await request(server()).get('/api/tasks/not-a-uuid').expect(400);
    await request(server()).get(`/api/tasks/${MISSING_ID}`).expect(404);

    const notFound = await request(server())
      .patch(`/api/tasks/${MISSING_ID}`)
      .send({ status: 'DONE' })
      .expect(404);
    expect(notFound.body.statusCode).toBe(404);
    expect(notFound.body).toHaveProperty('path');
    expect(notFound.body).toHaveProperty('timestamp');

    const created = await createTask({ title: 'Empty patch' });
    await request(server()).patch(`/api/tasks/${created.id}`).send({}).expect(400);
  });

  it('DELETE /api/tasks/:id returns 204 and removes the task', async () => {
    const created = await createTask({ title: 'Delete me' });

    await request(server()).delete(`/api/tasks/${created.id}`).expect(204);
    await request(server()).get(`/api/tasks/${created.id}`).expect(404);
    await request(server()).delete(`/api/tasks/${created.id}`).expect(404);
  });
});
