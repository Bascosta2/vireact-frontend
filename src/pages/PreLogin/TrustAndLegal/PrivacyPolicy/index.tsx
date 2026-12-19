import TrustLegalPage from '../TrustLegalPage';
import { legal, legalPaths } from '@/content/legal';
import { A, Contents, H2, H3, In, List, Reach, Updated } from '../parts';

const sections = [
    ['collect', 'Information we collect'],
    ['use', 'How we use it'],
    ['ai', 'AI processing'],
    ['improve', 'How Vireact learns'],
    ['share', 'Who we share it with'],
    ['platforms', 'Connected TikTok, YouTube and Instagram accounts'],
    ['cookies', 'Cookies, analytics and session recordings'],
    ['retention', 'How long we keep it'],
    ['rights', 'Your choices and rights'],
    ['security', 'Security'],
    ['children', 'Children'],
    ['transfers', 'International transfers'],
    ['california', 'Notice for California and other US states'],
    ['changes', 'Changes to this policy'],
    ['contact', 'Contact'],
] as const;

const processors: [string, string][] = [
    ['Railway and Vercel', 'host the Vireact app and website'],
    ['MongoDB', 'stores account and analysis data'],
    ['Amazon Web Services', 'stores uploaded and edited video files and renders edited videos'],
    ['OpenAI, Anthropic and Twelve Labs', 'analyze videos and text and write feedback, scripts, coach replies and edit plans (see AI processing)'],
    ['fal', 'generates AI shots (pictures and short clips) from text descriptions, when you use AI shots'],
    ['Replicate', 'generates images for animated videos, when that feature is on'],
    ['Bright Data', 'collects public information about public TikTok posts (see section 1)'],
    ['Stripe', 'handles payments; we never see or store your full card number'],
    ['Resend', 'sends account, billing and notification emails, including the optional "How did it do?" reminder'],
    ['Mailchimp', 'sends the free guide and the emails you sign up for'],
    ['PostHog', 'product analytics and session recordings'],
    ['Sentry', 'error reports so we can fix bugs'],
    ['Upstash', 'runs scheduled and background jobs'],
    ['Google', 'Sign in with Google, if you choose it'],
];

function PrivacyPolicy() {
    return (
        <TrustLegalPage title="Privacy Policy">
            <Updated date={legal.privacyUpdated} />
            <p>
                This policy explains what information {legal.companyName} (“Vireact”, “we”, “us”) collects when you use vireact.io and
                the Vireact app, how we use it, who we share it with, and the choices you have. We wrote it to be read, not skimmed past.
                If anything is unclear, ask us through <Reach topic="privacy" />.
            </p>
            <p className="font-medium text-white">The short version: we use your videos and data to give you results and to make Vireact better. We do not sell your personal information and we do not show you ads.</p>

            <Contents sections={sections} />

            <H2 id="collect">1. Information we collect</H2>
            <H3>Information you give us</H3>
            <List>
                <li><strong>Account details:</strong> your name, email address and password (stored only as a secure hash). If you sign in with Google, we receive your name, email address and profile picture from Google.</li>
                <li><strong>Videos you upload</strong> and what we produce from them: transcripts, frames, scores, feedback, view estimates, edit plans and edited videos.</li>
                <li><strong>Things you type:</strong> messages to the AI coach, script requests, editing briefs and story ideas, quiz answers, and messages you send through the contact form.</li>
                <li><strong>Account numbers you enter</strong>: where you post, your follower count and about how many views your videos usually get (used to size your view estimates), and the views a posted video received.</li>
                <li><strong>Billing details:</strong> your plan and subscription status. Card details go directly to Stripe.</li>
            </List>
            <H3>Information collected automatically</H3>
            <List>
                <li><strong>Usage data:</strong> pages and features you use, buttons you click, device and browser type, approximate location from your IP address, and referring links (for example, which ad or post brought you here).</li>
                <li><strong>Session recordings</strong> of how you move through the site (see section 7).</li>
                <li><strong>Error reports</strong> when something breaks.</li>
            </List>
            <H3>Information from connected accounts</H3>
            <p>If you connect TikTok, YouTube or Instagram, we receive the information described in section 6.</p>
            <H3>Public information about other videos</H3>
            <p>
                To learn what makes short videos perform, we collect publicly available information about public TikTok posts (such as view
                counts, captions, hashtags, sound names and posting times) through a data provider, Bright Data. For a small sample we briefly
                analyze the public video itself to measure things like cut timing, then delete the file. We do not use this to build profiles of
                individual people. If you are a creator and want your public posts excluded, tell us through <Reach topic="privacy" />.
            </p>

            <H2 id="use">2. How we use it</H2>
            <List>
                <li>To run Vireact: analyze and edit your videos, answer your questions, and save your work.</li>
                <li>To run your account: sign-in, security, billing, and the emails you need (verification, password reset, a video being ready).</li>
                <li>To post or schedule videos to your connected accounts, only when you ask us to.</li>
                <li>To improve Vireact, as described in section 4.</li>
                <li>To understand which marketing brings people to Vireact, so we spend less on what does not work.</li>
                <li>To prevent fraud and abuse and to comply with the law.</li>
            </List>
            <p>
                Where privacy laws such as the GDPR apply, we rely on: performing our contract with you (running the service), our legitimate
                interests (security, improving the product, understanding our marketing), your consent where we ask for it, and legal obligations.
            </p>

            <H2 id="ai">3. AI processing</H2>
            <p>
                Vireact uses AI models from OpenAI, Anthropic and Twelve Labs. To produce your results, we send them the relevant parts of your
                content: your video or frames from it, its transcript, and what you type. We use their business APIs, under terms that do not let
                them use API content to train their models. Twelve Labs keeps an indexed copy of each analyzed video so its results can be looked
                up later; deleting the video in Vireact deletes that copy too.
            </p>
            <H3>AI shots</H3>
            <p>
                When you use AI shots, our AI reads your video's transcript, picks moments that would suit a short cutaway, and writes a text
                description of a picture for each one. Only that text description, and the look of the style you chose, is sent to fal, which
                generates the picture and, once you approve it, a short clip. <strong>We do not send your video, your voice or pictures of your
                face to fal</strong>, and we do not create a face template or any other biometric identifier from your videos. Generated pictures
                and clips are checked by our AI before you see them, stored with your edit project, and deleted with it.
            </p>
            <p>AI makes mistakes. Scores, view estimates and suggestions are opinions to help you decide, not guarantees.</p>

            <H2 id="improve">4. How Vireact learns</H2>
            <p>
                Vireact gets better by comparing what it predicted with what actually happened. For this we use measurements from your videos,
                such as length, cut timing, pacing, hook type and scores, together with the performance numbers you enter or that your connected
                accounts report. We use these measurements to improve our models; we do not hand your video files to anyone for training, and we
                never publish your videos or identify you in anything we share. To opt out, tell us through <Reach topic="privacy" />, using the email address on your account.
            </p>

            <H2 id="share">5. Who we share it with</H2>
            <p>We do not sell or rent your personal information, and we do not share it for advertising. We share it only:</p>
            <List>
                <li><strong>With service providers</strong> that run parts of Vireact for us, under contracts that limit them to that job:</li>
            </List>
            <div className="overflow-x-auto">
                <table className="w-full text-base border-collapse mt-2">
                    <tbody>
                        {processors.map(([name, purpose]) => (
                            <tr key={name} className="border-b border-gray-800 align-top">
                                <td className="py-2 pr-4 font-medium text-white whitespace-nowrap">{name}</td>
                                <td className="py-2 text-gray-300">{purpose}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <List>
                <li><strong>With platforms you connect</strong>, when you tell us to post a video there.</li>
                <li><strong>When the law requires it</strong>, or to protect people's safety, our users, or Vireact.</li>
                <li><strong>If Vireact is sold or merged</strong>, with the new owner, who must keep this policy's promises for data collected under it.</li>
            </List>

            <H2 id="platforms">6. Connected TikTok, YouTube and Instagram accounts</H2>
            <p>Connecting an account is optional. When you connect one, we receive and store:</p>
            <List>
                <li>your basic profile (name, handle, profile picture, follower count);</li>
                <li>a list of your videos and their statistics (views, likes, comments, shares and, where the platform offers it, retention), refreshed about once a day;</li>
                <li>access tokens that let us do this, stored encrypted (AES-256-GCM).</li>
            </List>
            <p>
                We use this to show your real results, to check our predictions against them, and to post or schedule videos you choose. We only
                post when you ask. You can disconnect an account at any time on the Accounts page; we then revoke our access where the platform allows it and delete the account's tokens and its stored video list.
            </p>
            <p>
                <strong>YouTube:</strong> Vireact uses YouTube API Services. By connecting YouTube you agree to the{' '}
                <A href="https://www.youtube.com/t/terms">YouTube Terms of Service</A>, and Google's handling of your data is covered by the{' '}
                <A href="https://policies.google.com/privacy">Google Privacy Policy</A>. You can also remove Vireact's access from your{' '}
                <A href="https://myaccount.google.com/connections">Google account connections page</A>. Vireact's use of information received
                from Google APIs follows the <A href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</A>,
                including the Limited Use requirements.
            </p>
            <p>
                <strong>TikTok and Instagram:</strong> your use of those platforms is governed by their own terms and privacy policies. You can
                remove Vireact's access in TikTok's “Manage app permissions” settings or in Instagram's “Apps and websites” settings.
            </p>

            <H2 id="cookies">7. Cookies, analytics and session recordings</H2>
            <List>
                <li><strong>Essential:</strong> we store sign-in tokens and settings in your browser so you stay logged in. Vireact does not work without them.</li>
                <li><strong>Analytics:</strong> PostHog (served from t.vireact.io) records which pages and features are used, so we can find and fix what confuses people.</li>
                <li><strong>Session recordings:</strong> PostHog may record how you move, scroll and click on the site. Everything you type into form fields is masked and never recorded.</li>
                <li><strong>No advertising cookies:</strong> we do not use ad trackers or sell data to ad networks.</li>
            </List>
            <p>
                <strong>You can turn analytics and session recordings off</strong> on our <In to={legalPaths.cookies}>Cookies Preferences</In>{' '}
                page; we also turn them off when your browser sends a Global Privacy Control signal. You can block or clear cookies in your
                browser settings too.
            </p>

            <H2 id="retention">8. How long we keep it</H2>
            <List>
                <li><strong>Uploaded video files</strong> are deleted from our storage once the analysis finishes. The results, and the indexed copy at Twelve Labs, stay until you delete the video or your account.</li>
                <li><strong>Edit projects</strong> keep their source video, AI shots and exported videos until you delete the project or your account.</li>
                <li><strong>Account data</strong> is kept while your account is open, and deleted within 30 days of an account-deletion request, except what we must keep for tax, accounting or legal reasons.</li>
                <li><strong>AI request logs</strong> are deleted after 30 days unless kept to investigate a specific problem. <strong>Error reports</strong> are deleted after 30 days.</li>
                <li><strong>Quiz answers</strong> from visitors without an account are deleted after 180 days.</li>
            </List>

            <H2 id="rights">9. Your choices and rights</H2>
            <List>
                <li>Delete any video or edit project from inside the app.</li>
                <li>Disconnect TikTok, YouTube or Instagram on the Accounts page.</li>
                <li>Unsubscribe from marketing emails with the link in any of them. We still send emails about your account.</li>
                <li>Ask us to <strong>see, export, correct or delete</strong> your personal information, or to stop using it to improve Vireact.</li>
            </List>
            <p>
                To make a request, use <Reach topic="privacy">the contact form</Reach> and choose “Privacy or data request”, giving the email
                address on your account. We answer to that address, so we know the request came from you. We reply
                within 30 days. Depending on where you live (for example in the EU, the UK or California), you may have further rights, including
                to complain to your data protection authority. We will never treat you differently for using your rights.
            </p>

            <H2 id="security">10. Security</H2>
            <p>
                Data travels over encrypted connections (HTTPS). Passwords are hashed and connected-account tokens are encrypted. Access to
                production systems is limited and protected by keys. A small number of people at Vireact can open your account's videos, results
                and coach conversations, only to give you support, fix problems, check that results are accurate and keep Vireact safe; that
                access needs a private admin key. No system is perfectly secure; if a breach affects your information we will
                tell you and the authorities as the law requires.
            </p>

            <H2 id="children">11. Children</H2>
            <p>
                Vireact is not for children under 13, and we do not knowingly collect their information. If you are under 18, use Vireact only
                with a parent's or guardian's permission. If you believe a child under 13 has given us information, tell us through <Reach topic="privacy" /> and we will delete it.
            </p>

            <H2 id="transfers">12. International transfers</H2>
            <p>
                Vireact and its service providers are mainly in the United States. If you use Vireact from elsewhere, your information is
                transferred to and processed in the United States, using safeguards such as standard contractual clauses where the law requires them.
            </p>

            <H2 id="california">13. Notice for California and other US states</H2>
            <p>
                In the last 12 months we collected the categories of information described in section 1: identifiers (name, email, account
                ids), commercial information (your plan and payments), internet activity (usage data and session recordings), audio and video
                (your uploads), and inferences (scores and predictions about your videos). We collected them from you, your devices, the
                accounts you connect, and public sources, for the purposes in section 2, and shared them only with the service providers in
                section 5.
            </p>
            <List>
                <li><strong>We do not sell or “share” personal information</strong> (sharing for cross-context behavioral advertising), and have not in the last 12 months, including about anyone under 16.</li>
                <li>We do not use sensitive personal information to infer characteristics about you.</li>
                <li>Your browser's Global Privacy Control signal is honored: when it is on, we treat it as a request to opt out of selling and sharing, and we turn off analytics and session recordings in that browser.</li>
                <li>You can ask to know, delete, or correct your information, or appoint an authorized agent to ask for you, as described in section 9. We verify requests by checking them against your account email.</li>
            </List>

            <H2 id="changes">14. Changes to this policy</H2>
            <p>
                When we change this policy we update the date at the top. If a change is significant, for example a new use of your videos, we
                will tell you by email or in the app before it takes effect.
            </p>

            <H2 id="contact">15. Contact</H2>
            <p>
                Questions or requests about privacy: <Reach topic="privacy" />. The rules for using Vireact are
                in our <In to={legalPaths.terms}>Terms of Service</In>.
            </p>
        </TrustLegalPage>
    );
}

export default PrivacyPolicy;
