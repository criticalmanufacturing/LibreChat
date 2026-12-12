import { buildShareLinkUrl } from '../share';

const mockBaseUrl = jest.fn<string, []>();

jest.mock('librechat-data-provider', () => {
  const { resolveAppUrl } =
    jest.requireActual<typeof import('librechat-data-provider')>('librechat-data-provider');
  return { resolveAppUrl: (path: string) => resolveAppUrl(path, mockBaseUrl()) };
});

describe('buildShareLinkUrl', () => {
  it('includes the base path for subdirectory deployments', () => {
    mockBaseUrl.mockReturnValue('/librechat');
    expect(buildShareLinkUrl('reW8SsFGQEH1b1uzSHe4I')).toBe(
      'http://localhost:3080/librechat/share/reW8SsFGQEH1b1uzSHe4I',
    );
  });

  it('works when base path is root', () => {
    mockBaseUrl.mockReturnValue('');
    expect(buildShareLinkUrl('reW8SsFGQEH1b1uzSHe4I')).toBe(
      'http://localhost:3080/share/reW8SsFGQEH1b1uzSHe4I',
    );
  });
});
