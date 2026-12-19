/**
 * One place for the facts the legal, About and Contact pages share.
 *
 * OWNER: `companyName` should be the legal name of the business that runs Vireact (an LLC, or your own
 * name if you trade as a sole proprietor).
 * `supportEmail` stays empty until an inbox really receives mail (support@vireact.io only sends today). While it
 * is empty every page sends people to the contact form instead, whose messages land in the owner console.
 * `governingState` is the US state whose law governs the Terms (usually where the business is registered);
 * while it is empty the Terms fall back to wording without a named state.
 * Change the matching `...Updated` date whenever a page's text changes.
 */
export const legal = {
  productName: 'Vireact',
  companyName: 'Vireact',
  supportEmail: '',
  contactPath: '/contact',
  governingState: '',
  minimumAge: 13,
  privacyUpdated: 'December 18, 2026',
  termsUpdated: 'December 18, 2026',
  cookiesUpdated: 'December 16, 2026',
  accessibilityUpdated: 'December 16, 2026',
} as const;

export const legalPaths = {
  terms: '/terms-of-service',
  privacy: '/privacy-policy',
  cookies: '/cookies-preferences',
  accessibility: '/accessibility-statement',
} as const;
