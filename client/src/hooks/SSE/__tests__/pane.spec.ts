import { replaceNewConversationUrl } from '../pane';

jest.mock('librechat-data-provider', () => ({
  ...jest.requireActual('librechat-data-provider'),
  resolveAppUrl: (url: string) => (url.startsWith('/GenAI/') ? url : `/GenAI${url}`),
}));
jest.mock('@librechat/chat', () => ({ isStoppedRun: jest.fn(), resolveDetachedRunEnd: jest.fn() }));
jest.mock('@librechat/chat/react', () => ({}));
jest.mock('~/utils', () => ({ clearComposerDrafts: jest.fn(), resolveRunEndTarget: jest.fn() }));
jest.mock('../atoms', () => ({ activeRunFamily: jest.fn() }));

describe('replaceNewConversationUrl — subdirectory deployment (/GenAI)', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('replaces the base-prefixed new-conversation URL and keeps the base and query', () => {
    window.history.replaceState(null, '', '/GenAI/c/new?agent_id=a1');
    replaceNewConversationUrl('convo-1');
    expect(window.location.pathname).toBe('/GenAI/c/convo-1');
    expect(window.location.search).toBe('?agent_id=a1');
  });

  it('leaves other URLs untouched', () => {
    window.history.replaceState(null, '', '/GenAI/c/convo-0');
    replaceNewConversationUrl('convo-1');
    expect(window.location.pathname).toBe('/GenAI/c/convo-0');
  });
});
