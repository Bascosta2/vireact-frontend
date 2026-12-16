import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

// The page shell pulls in the site header (store, auth); the text is what these tests check.
vi.mock('./TrustLegalPage', () => ({
    default: ({ title, children }: { title: string; children: ReactNode }) => (
        <main>
            <h1>{title}</h1>
            {children}
        </main>
    ),
}));

import TermsOfService from './TermsOfService';
import PrivacyPolicy from './PrivacyPolicy';
import CookiesPreferences from './CookiesPreferences';
import AccessibilityStatement from './AccessibilityStatement';
import AgreementNote from '@/components/AgreementNote';
import { footerSections } from '@/components/Footer/footer-items';
import { legalPaths } from '@/content/legal';
import { analyticsOff, analyticsOptedOut, setAnalyticsOptOut } from '@/lib/analytics';

const html = (node: ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
const text = (node: ReactNode) => html(node).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const fakeBrowser = (gpc = false) => {
    const store = new Map<string, string>();
    vi.stubGlobal('window', {
        localStorage: {
            getItem: (k: string) => store.get(k) ?? null,
            setItem: (k: string, v: string) => void store.set(k, v),
            removeItem: (k: string) => void store.delete(k),
        },
    });
    vi.stubGlobal('navigator', { globalPrivacyControl: gpc });
    return store;
};

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('Terms of Service', () => {
    const terms = text(<TermsOfService />);

    it('states automatic renewal, trial conversion and how cancelling works', () => {
        expect(terms).toContain('renew automatically every month');
        expect(terms).toContain('When the trial ends, the plan you chose starts and your card is charged');
        expect(terms).toContain('keep your paid plan until the end of the period you already paid for');
    });

    it('covers AI shots: approval, labeling, no likeness, credits', () => {
        expect(terms).toContain('nothing is animated until you press Make');
        expect(terms).toContain('label realistic AI-generated content');
        expect(terms).toContain('We do not use your face or voice to make them');
        expect(terms).toContain('If a clip fails, its credit is returned automatically');
    });

    it('falls back to wording without a named state while governingState is empty', () => {
        expect(terms).toContain('the laws of the US state where');
        expect(terms).not.toContain('State of ,');
    });
});

describe('Privacy Policy', () => {
    const privacy = text(<PrivacyPolicy />);

    it('names fal and says exactly what AI shots send', () => {
        expect(privacy).toContain('fal');
        expect(privacy).toContain('We do not send your video, your voice or pictures of your face to fal');
        expect(privacy).toContain('biometric identifier');
    });

    it('has the US state notice and honors Global Privacy Control', () => {
        expect(privacy).toContain('We do not sell or “share” personal information');
        expect(privacy).toContain('Global Privacy Control');
    });

    it('links to the Terms and the cookie settings', () => {
        const markup = html(<PrivacyPolicy />);
        expect(markup).toContain(`href="${legalPaths.terms}"`);
        expect(markup).toContain(`href="${legalPaths.cookies}"`);
    });
});

describe('Cookies and Accessibility pages', () => {
    it('Cookies no longer claims a consent banner or marketing cookies, and has a real switch', () => {
        const markup = html(<CookiesPreferences />);
        expect(markup).not.toMatch(/Marketing Cookies|you'll see a cookie consent banner/i);
        expect(markup).toContain('role="switch"');
        expect(markup).toContain('aria-checked="true"');
    });

    it('Accessibility makes no audit or 48-hour promises', () => {
        const page = text(<AccessibilityStatement />);
        expect(page).not.toMatch(/48 hours|regular accessibility audits|trained in accessibility/);
        expect(page).toContain('Known limitations');
    });
});

describe('Agreement line and links', () => {
    it('AgreementNote links to the Terms and the Privacy Policy', () => {
        const markup = html(<AgreementNote action="creating an account" />);
        expect(markup).toContain('By creating an account, you agree');
        expect(markup).toContain(`href="${legalPaths.terms}"`);
        expect(markup).toContain(`href="${legalPaths.privacy}"`);
    });

    it('the footer has one Terms link at the new address', () => {
        const hrefs = footerSections.flatMap((s) => s.links.map((l) => l.href));
        expect(hrefs).toContain('/terms-of-service');
        expect(hrefs).not.toContain('/terms-of-services');
        expect(hrefs).not.toContain('/terms-and-conditions');
    });
});

describe('analytics opt-out', () => {
    it('is on by default, and the switch is remembered', () => {
        const store = fakeBrowser();
        expect(analyticsOff()).toBe(false);
        setAnalyticsOptOut(true);
        expect(analyticsOptedOut()).toBe(true);
        expect(store.get('vireact_analytics_off')).toBe('1');
        setAnalyticsOptOut(false);
        expect(analyticsOff()).toBe(false);
        expect(store.has('vireact_analytics_off')).toBe(false);
    });

    it('a Global Privacy Control signal turns analytics off and disables the switch', () => {
        fakeBrowser(true);
        expect(analyticsOff()).toBe(true);
        const markup = html(<CookiesPreferences />);
        expect(markup).toContain('aria-checked="false"');
        expect(markup).toContain('Global Privacy Control signal, so analytics stays off');
    });
});
