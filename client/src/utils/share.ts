import { resolveAppUrl } from 'librechat-data-provider';

export const buildShareLinkUrl = (shareId: string): string => {
  return new URL(resolveAppUrl(`/share/${shareId}`), window.location.origin).toString();
};
