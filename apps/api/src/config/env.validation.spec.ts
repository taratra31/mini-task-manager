import { validateEnv } from './env.validation.js';

describe('validateEnv', () => {
  const base = {
    NODE_ENV: 'test',
    PORT: '4000',
    DATABASE_URL: 'file:./test.db',
  };

  it('returns normalised and typed values', () => {
    expect(validateEnv(base)).toEqual({
      NODE_ENV: 'test',
      PORT: 4000,
      DATABASE_URL: 'file:./test.db',
      CORS_ORIGIN: 'http://localhost:3000',
    });
  });

  it('applies defaults for optional variables', () => {
    const result = validateEnv({ DATABASE_URL: 'file:./test.db' });

    expect(result.NODE_ENV).toBe('development');
    expect(result.PORT).toBe(4000);
    expect(result.CORS_ORIGIN).toBe('http://localhost:3000');
  });

  it('rejects an invalid PORT', () => {
    expect(() => validateEnv({ ...base, PORT: 'not-a-port' })).toThrow(/PORT/);
  });

  it('rejects a missing DATABASE_URL', () => {
    expect(() => validateEnv({ NODE_ENV: 'test', PORT: '4000' })).toThrow(/DATABASE_URL/);
  });

  it('rejects an unsupported NODE_ENV', () => {
    expect(() => validateEnv({ ...base, NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
  });
});
