import { expect } from 'chai';
import { isValidJwtDuration, parseEnv } from '../../src/config/env';

const base = {
  DB_USER: 'root',
  JWT_SECRET: 'a-test-secret-that-is-at-least-32-characters',
};

describe('parseEnv', () => {
  it('applies defaults, including no proxy trust', () => {
    const env = parseEnv(base);
    expect(env).to.include({ PORT: 5000, DB_NAME: 'notes_app', JWT_EXPIRES_IN: '1d', TRUST_PROXY: false });
  });

  it('accepts common JWT durations', () => {
    for (const value of ['15m', '12h', '1d', '7 days', '2 hours', '1.5h']) {
      expect(parseEnv({ ...base, JWT_EXPIRES_IN: value }).JWT_EXPIRES_IN).to.equal(value);
    }
  });

  it('rejects an empty or malformed JWT_EXPIRES_IN at startup', () => {
    expect(() => parseEnv({ ...base, JWT_EXPIRES_IN: '' })).to.throw(/JWT_EXPIRES_IN/);
    expect(() => parseEnv({ ...base, JWT_EXPIRES_IN: 'tomorrow' })).to.throw(/JWT_EXPIRES_IN/);
  });

  it('rejects durations that jsonwebtoken would reject or misread', () => {
    const rejected = [
      '1\tday', // tab between number and unit: the ms parser only allows spaces
      `${'1'.repeat(99)} d`, // over 100 characters: the ms parser refuses it
      '3600', // unitless strings are milliseconds in jsonwebtoken, i.e. 3.6 seconds
      '500ms', // under one second, so every token would expire immediately
      '1 fortnight', // unknown unit
    ];
    for (const value of rejected) {
      expect(isValidJwtDuration(value), value).to.equal(false);
      expect(() => parseEnv({ ...base, JWT_EXPIRES_IN: value })).to.throw(/JWT_EXPIRES_IN/);
    }
  });

  it('rejects database names that would need quoting', () => {
    expect(() => parseEnv({ ...base, DB_NAME: 'team`notes' })).to.throw(/DB_NAME/);
    expect(parseEnv({ ...base, DB_NAME: 'notes_app_2' }).DB_NAME).to.equal('notes_app_2');
  });

  it('parses TRUST_PROXY as boolean, hop count or address list', () => {
    expect(parseEnv({ ...base, TRUST_PROXY: 'true' }).TRUST_PROXY).to.equal(true);
    expect(parseEnv({ ...base, TRUST_PROXY: '1' }).TRUST_PROXY).to.equal(1);
    expect(parseEnv({ ...base, TRUST_PROXY: 'loopback, 10.0.0.0/8' }).TRUST_PROXY).to.equal('loopback, 10.0.0.0/8');
  });

  it('requires a long JWT secret', () => {
    expect(() => parseEnv({ DB_USER: 'root', JWT_SECRET: 'short' })).to.throw(/JWT_SECRET/);
  });
});
