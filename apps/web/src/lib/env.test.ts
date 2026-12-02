import { getApiBaseUrl } from './env';

describe('getApiBaseUrl', () => {
  const initialValue = process.env.NEXT_PUBLIC_API_URL;

  afterEach(() => {
    process.env.NEXT_PUBLIC_API_URL = initialValue;
  });

  it('falls back to the local API when no variable is defined', () => {
    delete process.env.NEXT_PUBLIC_API_URL;

    expect(getApiBaseUrl()).toBe('http://localhost:4000/api');
  });

  it('normalises the configured URL by removing trailing slashes', () => {
    process.env.NEXT_PUBLIC_API_URL = 'https://api.example.com/api/';

    expect(getApiBaseUrl()).toBe('https://api.example.com/api');
  });
});
