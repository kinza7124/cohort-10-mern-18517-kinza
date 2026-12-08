import { expect } from 'chai';
import type { Pool } from 'mysql2/promise';
import sinon from 'sinon';
import { escapeLike, MySqlNoteRepository } from '../../src/repositories/noteRepository';
import { MySqlUserRepository } from '../../src/repositories/userRepository';

type ExecuteStub = sinon.SinonStub<Parameters<Pool['execute']>, ReturnType<Pool['execute']>>;

function fakeDb(): { db: Pick<Pool, 'execute'>; execute: ExecuteStub } {
  const execute = sinon.stub() as unknown as ExecuteStub;
  return { db: { execute } as unknown as Pick<Pool, 'execute'>, execute };
}

const created = new Date('2026-01-01T00:00:00Z');
const noteRow = { id: 7, user_id: 3, title: 'T', content: '<p>c</p>', created_at: created, updated_at: created };
const userRow = { id: 3, name: 'Kinza', email: 'k@example.com', password_hash: 'h', created_at: created, updated_at: created };

describe('Data access layer', () => {
  afterEach(() => sinon.restore());

  describe('escapeLike', () => {
    it('escapes %, _ and backslash', () => {
      expect(escapeLike('50%_off\\')).to.equal('50\\%\\_off\\\\');
    });
  });

  describe('MySqlNoteRepository', () => {
    it('findAllByUser scopes by user and maps rows to camelCase', async () => {
      const { db, execute } = fakeDb();
      execute.resolves([[noteRow], []] as never);

      const notes = await new MySqlNoteRepository(db).findAllByUser(3);

      expect(execute.firstCall.args[1]).to.deep.equal([3]);
      expect(String(execute.firstCall.args[0])).to.match(/WHERE user_id = \?/);
      expect(notes).to.deep.equal([
        { id: 7, userId: 3, title: 'T', content: '<p>c</p>', createdAt: created, updatedAt: created },
      ]);
    });

    it('findAllByUser uses an escaped LIKE pattern when searching', async () => {
      const { db, execute } = fakeDb();
      execute.resolves([[], []] as never);

      await new MySqlNoteRepository(db).findAllByUser(3, '100%');

      expect(String(execute.firstCall.args[0])).to.match(/LIKE \?/);
      expect(execute.firstCall.args[1]).to.deep.equal([3, '%100\\%%', '%100\\%%']);
    });

    it('findByIdForUser returns null when no row matches', async () => {
      const { db, execute } = fakeDb();
      execute.resolves([[], []] as never);
      expect(await new MySqlNoteRepository(db).findByIdForUser(1, 3)).to.equal(null);
    });

    it('create inserts then reads back the new note', async () => {
      const { db, execute } = fakeDb();
      execute.onFirstCall().resolves([{ insertId: 7 }, []] as never);
      execute.onSecondCall().resolves([[noteRow], []] as never);

      const note = await new MySqlNoteRepository(db).create(3, { title: 'T', content: '<p>c</p>' });

      expect(execute.firstCall.args[1]).to.deep.equal([3, 'T', '<p>c</p>']);
      expect(note.id).to.equal(7);
    });

    it('update returns null when no row was affected', async () => {
      const { db, execute } = fakeDb();
      execute.resolves([{ affectedRows: 0 }, []] as never);

      const result = await new MySqlNoteRepository(db).update(7, 99, { title: 'x', content: '' });

      expect(result).to.equal(null);
      expect(execute.firstCall.args[1]).to.deep.equal(['x', '', 7, 99]);
    });

    it('delete reports whether a row was removed', async () => {
      const { db, execute } = fakeDb();
      execute.onFirstCall().resolves([{ affectedRows: 1 }, []] as never);
      execute.onSecondCall().resolves([{ affectedRows: 0 }, []] as never);
      const repo = new MySqlNoteRepository(db);

      expect(await repo.delete(7, 3)).to.equal(true);
      expect(await repo.delete(7, 3)).to.equal(false);
    });
  });

  describe('MySqlUserRepository', () => {
    it('findByEmail maps password_hash to passwordHash', async () => {
      const { db, execute } = fakeDb();
      execute.resolves([[userRow], []] as never);

      const user = await new MySqlUserRepository(db).findByEmail('k@example.com');

      expect(execute.firstCall.args[1]).to.deep.equal(['k@example.com']);
      expect(user).to.include({ id: 3, passwordHash: 'h' });
    });

    it('create inserts and returns the stored user', async () => {
      const { db, execute } = fakeDb();
      execute.onFirstCall().resolves([{ insertId: 3 }, []] as never);
      execute.onSecondCall().resolves([[userRow], []] as never);

      const user = await new MySqlUserRepository(db).create({ name: 'Kinza', email: 'k@example.com', passwordHash: 'h' });

      expect(execute.firstCall.args[1]).to.deep.equal(['Kinza', 'k@example.com', 'h']);
      expect(user.email).to.equal('k@example.com');
    });

    it('create throws if the inserted row cannot be read back', async () => {
      const { db, execute } = fakeDb();
      execute.onFirstCall().resolves([{ insertId: 3 }, []] as never);
      execute.onSecondCall().resolves([[], []] as never);

      try {
        await new MySqlUserRepository(db).create({ name: 'K', email: 'k@example.com', passwordHash: 'h' });
        expect.fail('expected create to throw');
      } catch (error) {
        expect((error as Error).message).to.match(/not found after insert/);
      }
    });
  });
});
