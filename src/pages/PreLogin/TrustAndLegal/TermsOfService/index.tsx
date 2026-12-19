import TrustLegalPage from '../TrustLegalPage';
import { legal, legalPaths } from '@/content/legal';
import { A, Contents, H2, In, List, Mail, Short, Updated } from '../parts';

const sections = [
    ['who', 'Who can use Vireact'],
    ['account', 'Your account'],
    ['billing', 'Plans, trials and billing'],
    ['content', 'Your content'],
    ['ai', 'AI results'],
    ['shots', 'AI shots'],
    ['rules', 'Rules for using Vireact'],
    ['connected', 'Connected accounts and posting'],
    ['copyright', 'Copyright complaints'],
    ['ours', 'Our software and your feedback'],
    ['ending', 'Suspension and closing your account'],
    ['warranty', 'Disclaimers'],
    ['liability', 'Limits on our liability'],
    ['indemnity', 'Your responsibility for claims'],
    ['law', 'Governing law and disputes'],
    ['changes', 'Changes to these terms'],
    ['general', 'General'],
    ['contact', 'Contact'],
] as const;

const law = legal.governingState
    ? `the laws of the State of ${legal.governingState}, USA`
    : `the laws of the US state where ${legal.companyName} is organized`;
const courts = legal.governingState ? `the state or federal courts located in ${legal.governingState}` : 'the state or federal courts of that state';

function TermsOfService() {
    return (
        <TrustLegalPage title="Terms of Service">
            <Updated date={legal.termsUpdated} />
            <p>
                These terms are an agreement between you and {legal.companyName} (“Vireact”, “we”, “us”) for using vireact.io and the Vireact
                app. By creating an account or using Vireact, you agree to them and to our <In to={legalPaths.privacy}>Privacy Policy</In>.
                If you do not agree, please do not use Vireact.
            </p>
            <Short>
                <List>
                    <li>You own your videos. We use them to give you results and to improve Vireact, as the Privacy Policy explains.</li>
                    <li>Paid plans renew every month until you cancel. Cancel any time; you keep your plan until the end of the month you paid for.</li>
                    <li>AI makes mistakes. Scores and view estimates are guidance, not promises.</li>
                    <li>Only post what you have the rights to, and label AI-generated content where platforms or laws require it.</li>
                    <li>Don't use Vireact to deceive, harass or impersonate anyone.</li>
                </List>
            </Short>

            <Contents sections={sections} />

            <H2 id="who">1. Who can use Vireact</H2>
            <p>
                You must be at least {legal.minimumAge} years old. If you are under 18, or under the age of adulthood where you live, a parent or
                guardian must agree to these terms for you. If you use Vireact for a business, you confirm you can agree to these terms for it,
                and “you” includes that business.
            </p>

            <H2 id="account">2. Your account</H2>
            <p>
                Give us accurate information and keep your password safe. You are responsible for what happens under your account, so tell us
                at <Mail to={legal.supportEmail} /> if you think someone else has used it. One person per account: do not share logins or open
                extra accounts to get more free use or more free trials.
            </p>

            <H2 id="billing">3. Plans, trials and billing</H2>
            <List>
                <li><strong>Plans.</strong> Vireact has a Free plan and paid plans. Each plan's price and monthly limits are shown on the <In to="/pricing">Pricing</In> page. Prices are in US dollars and do not include taxes, which we add where the law requires.</li>
                <li><strong>Automatic renewal.</strong> Paid plans are billed in advance and <strong>renew automatically every month</strong> at the then-current price, charged to the card you gave Stripe, until you cancel.</li>
                <li><strong>Free trials.</strong> Where offered, a free trial needs a card. You pay $0 when it starts. <strong>When the trial ends, the plan you chose starts and your card is charged</strong>, unless you cancel before the end date we show you. One free trial per person. Trials have their own, lower limits.</li>
                <li><strong>Cancelling.</strong> Cancel any time from Settings, under Manage billing. Cancelling stops the next renewal; you keep your paid plan until the end of the period you already paid for, and then move to the Free plan.</li>
                <li><strong>Refunds.</strong> Payments are not refundable, except where the law requires a refund or we tell you otherwise. If something went wrong with a charge, email <Mail to={legal.supportEmail} /> and we will look at it.</li>
                <li><strong>Changing plans.</strong> You can switch plans from Settings. Upgrades and downgrades take effect as shown before you confirm.</li>
                <li><strong>Price changes.</strong> We will email you at least 30 days before a price change affects your plan. If you do not want the new price, cancel before it starts.</li>
                <li><strong>Limits and promo codes.</strong> Monthly limits reset each month, and unused allowances do not carry over. Promo codes have the terms shown when you use them, can be used once per account, and have no cash value.</li>
            </List>

            <H2 id="content">4. Your content</H2>
            <p>
                “Your content” means the videos, audio, images and text you upload or type into Vireact. <strong>You keep ownership of your content.</strong>{' '}
                You give us a worldwide, non-exclusive, royalty-free licence to host, copy, process, analyze, edit and transform your content, and
                to share it with our service providers, only as needed to run Vireact for you and to improve it as described in the Privacy
                Policy. This licence ends when you delete the content or your account, except for copies we must keep for legal reasons and
                measurements that no longer identify you. We never publish your videos or post them anywhere without your instruction.
            </p>
            <p>
                You promise that you have the rights you need for your content, including any music, footage, logos and people that appear in it,
                and that your content follows these terms. Vireact does not check rights for you: music that is fine to use on one platform may
                not be licensed for another.
            </p>

            <H2 id="ai">5. AI results</H2>
            <p>
                Vireact uses AI to score videos, estimate views, write feedback, scripts and coach replies, and plan and make edits. AI output can
                be wrong, incomplete or similar to output other people receive. Scores, view estimates and breakout chances are predictions,
                not guarantees of views, followers or income. Review everything before you post or rely on it. You are responsible for what you publish.
            </p>
            <p>
                As between you and us, you own the edited videos and other output Vireact makes for you from your content, as far as the law
                allows, and you may use them for any lawful purpose, including commercially. Some AI-generated material may not be protected
                by copyright, and we cannot promise that output is unique to you.
            </p>

            <H2 id="shots">6. AI shots</H2>
            <p>
                AI shots are short pictures and clips that Vireact generates and places in your edit as cutaways. They are an early feature and
                may not be available on every account.
            </p>
            <List>
                <li><strong>You approve them.</strong> You see each picture before it becomes a clip, and nothing is animated until you press Make. You can remove any shot or turn AI shots off for an edit.</li>
                <li><strong>How they are made.</strong> Shots are generated from text descriptions of moments in your video, written by our AI. We do not use your face or voice to make them. If we ever offer shots that show your likeness, we will ask for your permission first.</li>
                <li><strong>Label them.</strong> TikTok, YouTube, Instagram and some laws require you to label realistic AI-generated content. Vireact reminds you, but turning on the platform's AI label when you post is your responsibility.</li>
                <li><strong>Shot credits.</strong> Each clip uses one shot from your plan's monthly allowance. Credits have no cash value, cannot be transferred, and do not carry over to the next month. If a clip fails, its credit is returned automatically.</li>
                <li><strong>Limits.</strong> Shots may be declined when a moment cannot be shown safely, or delayed when the service is busy. Do not use AI shots to depict real people, brands or events in a misleading way.</li>
            </List>

            <H2 id="rules">7. Rules for using Vireact</H2>
            <p>Do not use Vireact to:</p>
            <List>
                <li>break the law, or upload content you do not have the rights to;</li>
                <li>create or share sexual content involving anyone under 18, or intimate images of anyone without their consent;</li>
                <li>impersonate someone, or make content that falsely shows a real person saying or doing something, without their permission;</li>
                <li>present AI-generated content as real news or real events in a way meant to mislead;</li>
                <li>harass, threaten, or promote hatred or violence against people;</li>
                <li>spread malware, spam, or scams;</li>
                <li>copy, scrape, resell or reverse-engineer Vireact, get around its limits or security, or overload it; or</li>
                <li>build a competing product from Vireact's output or data.</li>
            </List>
            <p>We may remove content or limit features that break these rules.</p>

            <H2 id="connected">8. Connected accounts and posting</H2>
            <p>
                If you connect TikTok, YouTube or Instagram, you let Vireact read your profile and video statistics and, when you ask, post or
                schedule videos for you. We only post what you choose, when you choose. Each platform's own terms apply to what you post there,
                including the <A href="https://www.youtube.com/t/terms">YouTube Terms of Service</A>. Platforms can change or remove features,
                limit posting, or take down posts; we are not responsible for what a platform does. You can disconnect an account at any time on
                the Accounts page.
            </p>

            <H2 id="copyright">9. Copyright complaints</H2>
            <p>
                If you believe content in Vireact infringes your copyright, email <Mail to={legal.copyrightEmail} /> with: your contact details;
                the work you own; where the content is in Vireact; a statement that you believe in good faith the use is not authorized; a
                statement, under penalty of perjury, that your notice is accurate and you are the owner or allowed to act for the owner; and your
                physical or electronic signature. We may remove the content and will close the accounts of repeat infringers. If your content
                was removed by mistake, you can send a counter-notice to the same address.
            </p>

            <H2 id="ours">10. Our software and your feedback</H2>
            <p>
                Vireact's software, design, styles, templates, models and brand belong to us or our licensors. These terms let you use Vireact;
                they do not give you ownership of it. If you send us ideas or feedback, we may use them without paying you or owing you anything.
            </p>

            <H2 id="ending">11. Suspension and closing your account</H2>
            <p>
                You can stop using Vireact at any time. To delete your account and its data, email <Mail to={legal.privacyEmail} /> from your
                account email. We may suspend or close an account that breaks these terms, puts other people or Vireact at risk, or that the law
                requires us to close. Where it is reasonable we will tell you first and give you a chance to fix the problem or download your
                videos. If we stop offering Vireact altogether, we will give you at least 30 days' notice and refund any prepaid time you have
                not used. Sections 4 (the part about rights you promise you have), 5, 9 to 15 and 17 continue after your account closes.
            </p>

            <H2 id="warranty">12. Disclaimers</H2>
            <p>
                Vireact is provided “as is” and “as available”. As far as the law allows, we make no promises beyond those in these terms,
                including about results, accuracy, availability, or fitness for a particular purpose. We work to keep Vireact running and your
                work safe, but there may be outages and errors, so keep your own copies of anything important.
            </p>

            <H2 id="liability">13. Limits on our liability</H2>
            <p>
                As far as the law allows, we are not liable for indirect, incidental, special, consequential or punitive damages, or for lost
                profits, revenue, followers, views or data, arising from your use of Vireact. Our total liability for all claims about Vireact is
                limited to the greater of what you paid us in the 12 months before the claim and US $50. These limits do not apply to liability
                that cannot be limited by law, such as for fraud or for death or personal injury caused by negligence.
            </p>

            <H2 id="indemnity">14. Your responsibility for claims</H2>
            <p>
                If someone makes a claim against us because of content you uploaded or published, or because you broke these terms or the law,
                you agree to cover our reasonable costs and losses from that claim, including legal fees. This does not apply to the extent the
                claim was caused by our own fault.
            </p>

            <H2 id="law">15. Governing law and disputes</H2>
            <p>
                If you have a problem, email <Mail to={legal.supportEmail} /> first; most issues can be solved quickly, and we will try for at least
                30 days before either of us goes to court. These terms are governed by {law}, without regard to its conflict-of-law rules. Any
                dispute will be decided by {courts}, and both of us agree to their jurisdiction, except that either of us may bring a claim in a
                small-claims court where it qualifies. If you live in the EU, the UK or another place whose consumer laws give you rights that
                cannot be waived, including the right to bring a claim in your home courts, nothing in these terms takes those rights away.
            </p>

            <H2 id="changes">16. Changes to these terms</H2>
            <p>
                We may update these terms as Vireact changes. We will change the date at the top, and for important changes we will tell you
                by email or in the app at least 30 days before they apply. If you keep using Vireact after a change applies, the new terms
                apply to you; if you do not agree, cancel and stop using Vireact before then.
            </p>

            <H2 id="general">17. General</H2>
            <p>
                These terms and the Privacy Policy are the whole agreement between you and us about Vireact. If part of them cannot be
                enforced, the rest still applies. If we do not enforce a term straight away, we can still enforce it later. You may not
                transfer these terms to someone else without our permission; we may transfer them if Vireact is sold or merged, and the new
                owner must keep them. Neither of us is responsible for delays caused by events outside our reasonable control.
            </p>

            <H2 id="contact">18. Contact</H2>
            <p>
                Questions about these terms: <Mail to={legal.supportEmail} />, or the <In to="/contact">contact form</In>.
            </p>
        </TrustLegalPage>
    );
}

export default TermsOfService;
