import { describe, expect, it } from 'vitest';
import { PATH_STATE } from './constants';
import {
  isPersonalPath,
  learningPathState,
  nextMessageIndex,
  shouldLoadLearningPath,
  unitLabels,
} from './utils';

const query = (overrides) => ({ isPending: false, fetchStatus: 'idle', error: null, ...overrides });
const mutation = (overrides) => ({ isError: false, isSuccess: false, ...overrides });
const notBuilt = { status: 404, code: 'path_not_built' };

describe('shouldLoadLearningPath', () => {
  it('loads paths for onboarded learners only; internal users keep the full track', () => {
    expect(shouldLoadLearningPath({ is_internal: false, onboarded: true })).toBe(true);
    expect(shouldLoadLearningPath({ onboarded: true })).toBe(true);
    expect(shouldLoadLearningPath({ is_internal: true, onboarded: true })).toBe(false);
    expect(shouldLoadLearningPath({ is_internal: false, onboarded: false })).toBe(false);
    expect(shouldLoadLearningPath(null)).toBe(false);
  });
});

describe('learningPathState', () => {
  const state = (pathQuery, buildMutation = mutation(), shouldLoad = true) =>
    learningPathState({ shouldLoad, pathQuery, buildMutation });

  it('skips everything for internal users', () => {
    expect(state(query({ isPending: true, fetchStatus: 'idle' }), mutation(), false)).toBe(PATH_STATE.READY);
  });

  it('waits while checking, then shows the track for an existing or full path', () => {
    expect(state(query({ isPending: true, fetchStatus: 'fetching' }))).toBe(PATH_STATE.LOADING);
    expect(state(query({ data: { kind: 'personal' } }))).toBe(PATH_STATE.READY);
    expect(state(query({ data: { kind: 'full' } }))).toBe(PATH_STATE.READY);
  });

  it('builds a missing path, reports a failed build, and never loops after a build', () => {
    expect(state(query({ error: notBuilt }))).toBe(PATH_STATE.BUILDING);
    expect(state(query({ error: notBuilt }), mutation({ isError: true }))).toBe(PATH_STATE.BUILD_FAILED);
    expect(state(query({ error: notBuilt }), mutation({ isSuccess: true }))).toBe(PATH_STATE.READY);
  });

  it('lets the track decide when the check itself fails', () => {
    expect(state(query({ error: { status: 0, code: null } }))).toBe(PATH_STATE.READY);
    expect(state(query({ error: { status: 404, code: 'not_found' } }))).toBe(PATH_STATE.READY);
  });
});

describe('path vocabulary', () => {
  it('calls the groups of a personal path stages', () => {
    expect(isPersonalPath({ path: { kind: 'personal' } })).toBe(true);
    expect(isPersonalPath({ path: { kind: 'full' } })).toBe(false);
    expect(isPersonalPath({})).toBe(false);
    expect(unitLabels({ path: { kind: 'personal' } }).singular).toBe('Stage');
    expect(unitLabels({}).singular).toBe('Module');
  });

  it('rotates building messages', () => {
    expect(nextMessageIndex(0, 3)).toBe(1);
    expect(nextMessageIndex(2, 3)).toBe(0);
  });
});
