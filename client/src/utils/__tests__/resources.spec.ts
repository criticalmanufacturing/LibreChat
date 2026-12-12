import { ResourceType } from 'librechat-data-provider';
import { getResourceConfig } from '../resources';

jest.mock('librechat-data-provider', () => ({
  ...jest.requireActual('librechat-data-provider'),
  resolveAppUrl: (url: string) => `/GenAI${url}`,
}));

describe('getResourceConfig URLs — subdirectory deployment (/GenAI)', () => {
  it('includes the base in the agent link', () => {
    const url = getResourceConfig(ResourceType.AGENT)?.getResourceUrl?.('agent_1');
    expect(url).toBe(`${window.location.origin}/GenAI/c/new?agent_id=agent_1`);
  });

  it('includes the base in the remote agent API endpoint', () => {
    const url = getResourceConfig(ResourceType.REMOTE_AGENT)?.getResourceUrl?.('x');
    expect(url).toBe(`${window.location.origin}/GenAI/api/v1/responses`);
  });
});
