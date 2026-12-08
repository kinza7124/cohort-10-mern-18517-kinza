import { expect } from 'chai';
import sinon from 'sinon';
import { AppError } from '../../src/errors/AppError';
import { NoteService } from '../../src/services/noteService';
import { InMemoryNoteRepository, silentLogger } from '../helpers/fakes';

describe('NoteService', () => {
  let repo: InMemoryNoteRepository;
  let service: NoteService;

  beforeEach(() => {
    repo = new InMemoryNoteRepository();
    service = new NoteService(repo, silentLogger);
  });

  afterEach(() => sinon.restore());

  it('creates a note with a trimmed title and sanitized content', async () => {
    const note = await service.create(1, {
      title: '  Shopping  ',
      content: '<p>Milk<script>alert(1)</script></p><img src=x onerror=alert(1)>',
    });

    expect(note.title).to.equal('Shopping');
    expect(note.content).to.equal('<p>Milk</p>');
    expect(note.userId).to.equal(1);
  });

  it('keeps allowed rich text formatting', async () => {
    const html = '<h2>Plan</h2><ul><li><strong>Bold</strong> and <em>italic</em></li></ul>';
    const note = await service.create(1, { title: 'Plan', content: html });
    expect(note.content).to.equal(html);
  });

  it('lists only the requesting user\'s notes', async () => {
    await service.create(1, { title: 'Mine', content: '' });
    await service.create(2, { title: 'Theirs', content: '' });

    const notes = await service.list(1);
    expect(notes.map((n) => n.title)).to.deep.equal(['Mine']);
  });

  it('passes a trimmed search term to the repository and ignores blank searches', async () => {
    const spy = sinon.spy(repo, 'findAllByUser');
    await service.list(1, '  milk ');
    await service.list(1, '   ');
    expect(spy.firstCall.args).to.deep.equal([1, 'milk']);
    expect(spy.secondCall.args).to.deep.equal([1, undefined]);
  });

  it('get throws 404 for a note owned by someone else', async () => {
    const note = await service.create(2, { title: 'Private', content: '' });
    try {
      await service.get(1, note.id);
      expect.fail('expected get to throw');
    } catch (error) {
      expect(error).to.be.instanceOf(AppError);
      expect((error as AppError).statusCode).to.equal(404);
    }
  });

  it('updates an existing note', async () => {
    const note = await service.create(1, { title: 'Old', content: '<p>old</p>' });
    const updated = await service.update(1, note.id, { title: 'New', content: '<p>new</p>' });
    expect(updated).to.include({ id: note.id, title: 'New', content: '<p>new</p>' });
  });

  it('update throws 404 when the note does not exist', async () => {
    try {
      await service.update(1, 42, { title: 'x', content: '' });
      expect.fail('expected update to throw');
    } catch (error) {
      expect((error as AppError).statusCode).to.equal(404);
    }
  });

  it('removes a note and throws 404 on a second delete', async () => {
    const note = await service.create(1, { title: 'Temp', content: '' });
    await service.remove(1, note.id);
    try {
      await service.remove(1, note.id);
      expect.fail('expected remove to throw');
    } catch (error) {
      expect((error as AppError).statusCode).to.equal(404);
    }
  });
});
