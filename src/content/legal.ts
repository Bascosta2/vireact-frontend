/**
 * One place for the facts the legal, About and Contact pages share.
 *
 * OWNER: `companyName` should be the legal name of the business that runs Vireact (an LLC, or your own
 * name if you trade as a sole proprietor), and `supportEmail` must be an inbox someone reads.
 * `governingState` is the US state whose law governs the Terms (usually where the business is registered);
 * while it is empty the Terms fall back to wording without a named state.
 * Change the matching `...Updated` date whenever a page's text changes.
 */
export const legal = {
  productName: 'Vireact',
  companyName: 'Vireact',
  supportEmail: 'support@vireact.io',
  privacyEmail: 'support@vireact.io',
  /** Where copyright (DMCA) notices go. */
  copyrightEmail: 'support@vireact.io',
  governingState: '',
  minimumAge: 13,
  privacyUpdated: 'December 16, 2026',
  termsUpdated: 'December 16, 2026',
  cookiesUpdated: 'December 16, 2026',
  accessibilityUpdated: 'December 16, 2026',
} as const;

export const legalPaths = {
  terms: '/terms-of-service',
  privacy: '/privacy-policy',
  cookies: '/cookies-preferences',
  accessibility: '/accessibility-statement',
} as const;
