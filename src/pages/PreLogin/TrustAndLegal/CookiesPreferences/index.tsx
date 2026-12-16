import { useState } from 'react';
import TrustLegalPage from '../TrustLegalPage';
import { legal, legalPaths } from '@/content/legal';
import { analyticsOptedOut, privacySignalOn, setAnalyticsOptOut } from '@/lib/analytics';
import { A, H2, In, List, Mail, Updated } from '../parts';

const stored: [string, string, string][] = [
    ['Sign-in', 'Keeps you logged in and remembers your account and role on this device.', 'Until you log out'],
    ['Settings', 'Remembers choices such as your analytics preference below.', 'Until you clear it'],
    ['Quiz progress', 'Keeps your answers if you leave the free quiz and come back.', 'Until you finish or clear it'],
    ['Where you came from', 'The link or ad that first brought you to Vireact, so we know which marketing works.', 'Until you clear it'],
    ['Google sign-in', 'A short-lived cookie while you sign in with Google.', 'Minutes'],
    ['Stripe', 'Set by Stripe on its checkout and billing pages to process payments and prevent fraud.', 'See Stripe'],
];

function AnalyticsSwitch() {
    const gpc = privacySignalOn();
    const [on, setOn] = useState(() => !gpc && !analyticsOptedOut());
    const flip = () => {
        const next = !on;
        setAnalyticsOptOut(!next);
        setOn(next);
    };
    return (
        <div className="rounded-xl border border-gray-800 bg-white/[0.02] p-5">
            <div className="flex items-start justify-between gap-6">
                <div>
                    <p id="analytics-label" className="font-semibold text-white">Analytics and session recordings</p>
                    <p id="analytics-desc" className="mt-1 text-base text-gray-400">
                        Helps us see which pages and features confuse people. Never used for ads.
                    </p>
                </div>
                <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    aria-labelledby="analytics-label"
                    aria-describedby="analytics-desc"
                    disabled={gpc}
                    onClick={flip}
                    className={`relative mt-1 h-7 w-12 shrink-0 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 disabled:opacity-50 ${on ? 'bg-orange-500' : 'bg-gray-600'}`}
                >
                    <span className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : ''}`} />
                </button>
            </div>
            <p role="status" className="mt-3 text-sm text-gray-400">
                {gpc
                    ? 'Off: your browser sends a Global Privacy Control signal, so analytics stays off.'
                    : on
                      ? 'On in this browser.'
                      : 'Off in this browser. Nothing is sent to our analytics provider.'}
            </p>
        </div>
    );
}

function CookiesPreferences() {
    return (
        <TrustLegalPage title="Cookies Preferences">
            <Updated date={legal.cookiesUpdated} />
            <p>
                This page lists what Vireact stores in your browser, why, and how to turn off the parts you do not need. We do not use
                advertising cookies, ad pixels, or cross-site trackers, so there is no cookie banner to click through.
            </p>

            <H2 id="choice">Your choice</H2>
            <AnalyticsSwitch />
            <p className="text-base text-gray-400">
                The setting is saved in this browser only. If you use Vireact on another device or browser, set it there too.
            </p>

            <H2 id="essential">Essential storage</H2>
            <p>Vireact needs these to work, so they cannot be turned off here.</p>
            <div className="overflow-x-auto">
                <table className="w-full text-base border-collapse mt-2">
                    <thead>
                        <tr className="border-b border-gray-700 text-left text-white">
                            <th className="py-2 pr-4 font-semibold">What</th>
                            <th className="py-2 pr-4 font-semibold">Why</th>
                            <th className="py-2 font-semibold">How long</th>
                        </tr>
                    </thead>
                    <tbody>
                        {stored.map(([what, why, how]) => (
                            <tr key={what} className="border-b border-gray-800 align-top">
                                <td className="py-2 pr-4 font-medium text-white whitespace-nowrap">{what}</td>
                                <td className="py-2 pr-4 text-gray-300">{why}</td>
                                <td className="py-2 text-gray-400 whitespace-nowrap">{how}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <H2 id="analytics">Analytics and session recordings</H2>
            <p>
                When analytics is on, PostHog (served from t.vireact.io) stores an id in your browser and records which pages and features you
                use. It may also record how you move, scroll and click, so we can see where people get stuck. Everything typed into form fields
                is masked and never recorded. Read more in section 7 of the <In to={legalPaths.privacy}>Privacy Policy</In>.
            </p>

            <H2 id="other">Other ways to control storage</H2>
            <List>
                <li>Clear or block cookies and site data in your browser settings. Clearing them logs you out.</li>
                <li>Turn on Global Privacy Control in your browser or an extension; we treat it as “analytics off”.</li>
                <li>Stripe's cookies are covered by the <A href="https://stripe.com/cookies-policy/legal">Stripe Cookie Policy</A>.</li>
            </List>

            <H2 id="contact">Questions</H2>
            <p>Email <Mail /> or use the <In to="/contact">contact form</In>.</p>
        </TrustLegalPage>
    );
}

export default CookiesPreferences;
