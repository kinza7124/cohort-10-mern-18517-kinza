import { expect } from 'chai';
import { EventEmitter } from 'node:events';
import sinon from 'sinon';
import { enforceUtcSessions, UTC_SESSION_SQL, type ConnectionEvents, type SessionConnection } from '../../src/db/pool';
import { silentLogger } from '../helpers/fakes';

function fakeConnection(error: Error | null): SessionConnection & { query: sinon.SinonSpy; destroy: sinon.SinonSpy } {
  return {
    query: sinon.spy((_sql: string, callback: (err: Error | null) => void) => callback(error)),
    destroy: sinon.spy(),
  };
}

describe('enforceUtcSessions', () => {
  afterEach(() => sinon.restore());

  it('sets the session time zone to UTC on every new connection', () => {
    const events = new EventEmitter();
    enforceUtcSessions(events as unknown as ConnectionEvents, silentLogger);

    const connection = fakeConnection(null);
    events.emit('connection', connection);

    expect(connection.query.calledOnceWith(UTC_SESSION_SQL)).to.equal(true);
    expect(connection.destroy.called).to.equal(false);
  });

  it('destroys the connection and logs when the time zone cannot be set', () => {
    const events = new EventEmitter();
    const logError = sinon.spy(silentLogger, 'error');
    enforceUtcSessions(events as unknown as ConnectionEvents, silentLogger);

    const connection = fakeConnection(new Error("Unknown or incorrect time zone: '+00:00'"));
    events.emit('connection', connection);

    expect(connection.destroy.calledOnce).to.equal(true);
    expect(logError.calledOnce).to.equal(true);
  });
});
