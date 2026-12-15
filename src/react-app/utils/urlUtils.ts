import { isDevHost, ROOT_DOMAIN, normalizeSubdomain, validateSubdomain } from './subdomain.ts';

/**
 * Get the frontend base URL for generating shareable links.
 * Uses environment variable if set, otherwise uses production domain.
 */
function localFrontendOrigin(): string | undefined {
  if (typeof window !== 'undefined' && isDevHost(window.location.hostname)) {
    return window.location.origin;
  }
}

export function getFrontendUrl(): string {
  const localOrigin = localFrontendOrigin();
  if (localOrigin) return localOrigin;

  // Use the configured origin for a deployed frontend.
  const envUrl = import.meta.env?.VITE_FRONTEND_URL;
  if (envUrl) {
    return envUrl.replace(/\/$/, ''); // Remove trailing slash
  }

  return `https://${ROOT_DOMAIN}`;
}

/**
 * Generate a shareable public exam link
 */
export function getPublicExamLink(token: string): string {
  const baseUrl = getFrontendUrl();
  return `${baseUrl}/public-exam/${token}`;
}

/**
 * Generate a shareable exam view link
 */
export function getExamViewLink(examId: number | string): string {
  const baseUrl = getFrontendUrl();
  return `${baseUrl}/exam-view/${examId}`;
}

/** Preserve local share URLs when running on a local frontend. */
export function normalizeShareUrl(
  url: string | null | undefined,
  instituteSubdomain?: string | null,
  frontendOrigin = getFrontendUrl(),
): string {
  if (!url) return '';
  let link: URL;
  let destination: URL;
  try {
    destination = new URL(frontendOrigin);
    link = new URL(url, destination);
  } catch {
    return url;
  }
  if (!link.pathname.startsWith('/public-exam/')) return url;

  if (link.protocol !== 'http:' && link.protocol !== 'https:') return '';
  const tenantSuffix = `.${ROOT_DOMAIN}`;
  const local = isDevHost(destination.hostname);
  const canonicalTenant = link.hostname.endsWith(tenantSuffix)
    ? link.hostname.slice(0, -tenantSuffix.length)
    : null;
  const configuredSlug = normalizeSubdomain(instituteSubdomain);
  const slug = configuredSlug && !validateSubdomain(configuredSlug) ? configuredSlug : null;
  const legacyRoot = link.hostname === ROOT_DOMAIN || link.hostname === 'localhost' || link.hostname === '127.0.0.1';
  if (canonicalTenant && local && !validateSubdomain(canonicalTenant)) {
    destination.hostname = `${canonicalTenant}.localhost`;
  } else if (legacyRoot && slug) {
    destination.hostname = `${slug}.${local ? 'localhost' : ROOT_DOMAIN}`;
    if (!local) {
      destination.protocol = 'https:';
      destination.port = '';
    }
  } else if (!(legacyRoot && (local || link.hostname !== ROOT_DOMAIN))) {
    return url;
  }
  return `${destination.origin}${link.pathname}${link.search}${link.hash}`;
}
