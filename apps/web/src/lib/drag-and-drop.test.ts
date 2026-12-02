import { getDropStatus } from '@/lib/drag-and-drop';

describe('getDropStatus', () => {
  it('returns the target status when dropping on another column', () => {
    expect(getDropStatus('DONE', 'TODO')).toBe('DONE');
    expect(getDropStatus('IN_PROGRESS', 'DONE')).toBe('IN_PROGRESS');
  });

  it('ignores a drop on the current column', () => {
    expect(getDropStatus('TODO', 'TODO')).toBeNull();
  });

  it('ignores a drop outside a column or on an unknown target', () => {
    expect(getDropStatus(undefined, 'TODO')).toBeNull();
    expect(getDropStatus(null, 'TODO')).toBeNull();
    expect(getDropStatus(42, 'TODO')).toBeNull();
    expect(getDropStatus('UNKNOWN', 'TODO')).toBeNull();
  });
});
