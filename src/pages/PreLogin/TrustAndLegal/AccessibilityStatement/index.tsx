import TrustLegalPage from '../TrustLegalPage';
import { legal } from '@/content/legal';
import { H2, In, List, Mail, Updated } from '../parts';

function AccessibilityStatement() {
    return (
        <TrustLegalPage title="Accessibility Statement">
            <Updated date={legal.accessibilityUpdated} />
            <p>
                We want everyone to be able to use Vireact, including people who use a keyboard, a screen reader, magnification, or captions.
                Our goal is to meet the Web Content Accessibility Guidelines (WCAG) 2.1 at level AA. We are a small team and are not there on
                every page yet, so this page says plainly what works, what does not, and how to reach us.
            </p>

            <H2 id="works">What we do</H2>
            <List>
                <li><strong>Keyboard:</strong> the app can be used with a keyboard, with visible focus outlines and a “Skip to content” link. Press Ctrl+K (⌘K on Mac) to jump to any page.</li>
                <li><strong>Screen readers:</strong> we use headings, labels and landmarks, and announce many status and progress messages as they change.</li>
                <li><strong>Motion:</strong> animations are reduced when your device asks for reduced motion.</li>
                <li><strong>Captions:</strong> edited videos come with captions burned in, and you can edit the caption text before you export.</li>
                <li><strong>Zoom and small screens:</strong> pages work when zoomed and on phones.</li>
            </List>

            <H2 id="limits">Known limitations</H2>
            <List>
                <li>The video preview and timeline in the editor are visual. A screen reader can use the controls around them, but not the picture itself.</li>
                <li>Captions and transcripts are written by AI and can contain mistakes. Check them before you post.</li>
                <li>Some charts and score visuals do not yet have a full text alternative.</li>
                <li>Some older marketing pages have not been fully checked for color contrast.</li>
                <li>Checkout and billing pages are run by Stripe, and Google sign-in by Google; their accessibility is up to them.</li>
            </List>

            <H2 id="contact">Tell us about a barrier</H2>
            <p>
                If something stops you from using Vireact, email <Mail to={legal.supportEmail} /> or use the{' '}
                <In to="/contact">contact form</In>. Tell us the page and what happened, and we will reply within a few business days. If you
                need information from our site in another format, ask and we will help.
            </p>
        </TrustLegalPage>
    );
}

export default AccessibilityStatement;
