import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = 'rentlink-test-secret';

const { protect, isTenant, isLandlord } = await import('../middlewares/authMiddleware.js');

const createResponse = () => ({
  status: jest.fn().mockReturnThis(),
  json: jest.fn()
});

describe('Authentication middleware', () => {
  test('rejects a request without a token', () => {
    const req = { headers: {} };
    const res = createResponse();
    const next = jest.fn();

    protect(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Unauthorized' });
    expect(next).not.toHaveBeenCalled();
  });

  test('rejects an invalid token', () => {
    const req = { headers: { authorization: 'Bearer invalid-token' } };
    const res = createResponse();
    const next = jest.fn();

    protect(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Invalid or expired token' });
    expect(next).not.toHaveBeenCalled();
  });

  test('rejects an expired token', () => {
    const token = jwt.sign(
      { id: 'tenant-1', role: 'tenant' },
      process.env.JWT_SECRET,
      { expiresIn: -1 }
    );
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = createResponse();
    const next = jest.fn();

    protect(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: 'Invalid or expired token' });
    expect(next).not.toHaveBeenCalled();
  });

  test('accepts a valid token and attaches its user to the request', () => {
    const user = { id: 'tenant-1', role: 'tenant' };
    const token = jwt.sign(user, process.env.JWT_SECRET);
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = createResponse();
    const next = jest.fn();

    protect(req, res, next);

    expect(req.user).toMatchObject(user);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  test('allows a tenant to access tenant routes', () => {
    const req = { user: { role: 'tenant' } };
    const res = createResponse();
    const next = jest.fn();

    isTenant(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  test('blocks a landlord from accessing tenant routes', () => {
    const req = { user: { role: 'landlord' } };
    const res = createResponse();
    const next = jest.fn();

    isTenant(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ message: 'Access denied' });
    expect(next).not.toHaveBeenCalled();
  });

  test('allows a landlord to access landlord routes', () => {
    const req = { user: { role: 'landlord' } };
    const res = createResponse();
    const next = jest.fn();

    isLandlord(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  test('blocks a tenant from accessing landlord routes', () => {
    const req = { user: { role: 'tenant' } };
    const res = createResponse();
    const next = jest.fn();

    isLandlord(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ message: 'Access denied' });
    expect(next).not.toHaveBeenCalled();
  });
});
