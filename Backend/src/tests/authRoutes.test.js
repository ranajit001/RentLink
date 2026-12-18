import express from 'express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.JWT_SECRET = 'rentlink-test-access-secret';
process.env.JWT_REFRESH_SECRET = 'rentlink-test-refresh-secret';

const { default: authRoutes } = await import('../routes/authRoutes.js');
const { default: User } = await import('../models/User.js');

let mongoServer;
const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/auth', authRoutes);

const user = {
  name: 'Test Tenant',
  email: 'tenant@example.test',
  role: 'tenant',
  contactInfo: '555-0101',
  password: 'correct-password'
};

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

beforeEach(async () => {
  await mongoose.connection.dropDatabase();
  await User.create({
    ...user,
    password: await argon2.hash(user.password)
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Authentication routes with a test database', () => {
  test('returns not found when the user does not exist', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'unknown@example.test',
        password: user.password,
        role: 'tenant'
      });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('User not found');
  });

  test('rejects a login with the wrong password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: user.email,
        password: 'wrong-password',
        role: 'tenant'
      });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Invalid credentials');
  });

  test('logs in and returns a valid access token', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: user.email,
        password: user.password,
        role: 'tenant'
      });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Login successful');
    expect(response.body.user).toMatchObject({
      email: user.email,
      role: 'tenant'
    });
    expect(jwt.verify(response.body.accessToken, process.env.JWT_SECRET)).toMatchObject({
      id: response.body.user._id,
      role: user.role
    });
    expect(response.headers['set-cookie'][0]).toContain('refreshToken=');
  });

  test('rejects a refresh request without a refresh cookie', async () => {
    const response = await request(app).get('/api/auth/refresh-token');

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('No refresh token found');
  });

  test('logs out and clears the refresh cookie', async () => {
    const response = await request(app).post('/api/auth/logout');

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Logged out successfully');
    expect(response.headers['set-cookie'][0]).toContain('refreshToken=;');
  });

  test('registers a new user in the database', async () => {
    const newUser = {
      name: 'New Landlord',
      email: 'landlord@example.test',
      password: 'another-password',
      role: 'landlord'
    };

    const response = await request(app)
      .post('/api/auth/register')
      .send(newUser);

    expect(response.status).toBe(201);
    expect(response.body.message).toBe('User registered successfully');

    const savedUser = await User.findOne({ email: newUser.email });
    expect(savedUser).not.toBeNull();
    expect(savedUser.role).toBe('landlord');
    expect(savedUser.password).not.toBe(newUser.password);
    await expect(argon2.verify(savedUser.password, newUser.password)).resolves.toBe(true);
  });

  test('does not register an existing user twice', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send(user);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('User already exists');
    expect(await User.countDocuments({ email: user.email })).toBe(1);
  });
});
