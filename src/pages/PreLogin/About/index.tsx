import { Link } from 'react-router-dom';
import PreLoginPage from '@/components/Layout/PreLoginPage';
import SectionHeader from '@/components/SectionHeader';
import { IoSparkles, IoScan, IoChatbubbles, IoFilm, IoTrendingUp } from 'react-icons/io5';
import { founderStory } from '@/content/founderStory';
import { legal } from '@/content/legal';

const steps = [
  {
    icon: IoScan,
    title: 'Check a video before you post it',
    body: 'Upload a short of up to 3 minutes. Vireact scores the hook, pacing, audio and captions scene by scene and shows the exact moments viewers are likely to swipe away.',
  },
  {
    icon: IoTrendingUp,
    title: 'Know what to change',
    body: 'Every note comes with a fix: what to cut, what to keep and the line to say instead.',
  },
  {
    icon: IoChatbubbles,
    title: 'Plan the next one',
    body: 'Ask the AI coach follow-up questions about your video and get scripts built from what worked and what did not.',
  },
  {
    icon: IoFilm,
    title: 'Edit in one place',
    body: 'The Skills Editor cuts dead air and retakes, adds captions and animates your video in the style you pick.',
  },
];

const principles = [
  { title: 'Specific over generic', body: 'Advice points at a second in your video and a line you can use, not “make your hook stronger”.' },
  { title: 'No empty promises', body: 'We never promise views. Scores explain their reasons so you can judge them yourself.' },
  { title: 'Your content stays yours', body: 'We use your videos to give you results. We never sell your data. Read the Privacy Policy for the details.' },
];

function About() {
  return (
    <PreLoginPage>
      <div className="container mx-auto px-4 max-w-5xl pb-16">
        <SectionHeader badge="About Vireact" title="Feedback on your video before the algorithm gives it" icon={<IoSparkles className="w-4 h-4 text-gray-400" />} className="pt-12" />

        <p className="text-lg sm:text-xl text-gray-300 leading-relaxed text-center max-w-3xl mx-auto -mt-2">
          Vireact is an AI video coach for short-form creators on TikTok, YouTube Shorts and Instagram Reels. It shows you why a video
          might lose viewers and how to fix it while you can still change it.
        </p>

        {founderStory.verified && (
          <section className="glassmorphism rounded-2xl p-6 sm:p-8 border border-gradient-primary mt-12" aria-labelledby="about-founder">
            <h2 id="about-founder" className="text-2xl font-bold text-white mb-4">Why we built it</h2>
            <p className="text-gray-300 text-lg leading-relaxed">{founderStory.paragraph}</p>
          </section>
        )}

        <section className="mt-14" aria-labelledby="about-what">
          <h2 id="about-what" className="text-2xl sm:text-3xl font-bold text-white text-center mb-8">What Vireact does</h2>
          <div className="grid sm:grid-cols-2 gap-5">
            {steps.map(({ icon: Icon, title, body }) => (
              <div key={title} className="glassmorphism rounded-2xl p-6 border border-gradient-primary">
                <span className="w-11 h-11 bg-gradient-primary rounded-xl flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-white" aria-hidden />
                </span>
                <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
                <p className="text-gray-400 leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-14" aria-labelledby="about-principles">
          <h2 id="about-principles" className="text-2xl sm:text-3xl font-bold text-white text-center mb-8">How we work</h2>
          <div className="grid md:grid-cols-3 gap-5">
            {principles.map((p) => (
              <div key={p.title} className="rounded-2xl p-6 border border-gray-800 bg-white/[0.02]">
                <h3 className="text-lg font-semibold text-white mb-2">{p.title}</h3>
                <p className="text-gray-400 leading-relaxed">{p.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-14 text-center" aria-labelledby="about-next">
          <h2 id="about-next" className="text-2xl font-bold text-white mb-3">Try it on your next video</h2>
          <p className="text-gray-400 mb-6">
            Questions first? <Link to="/contact" className="text-secondary hover:underline">Send us a message</Link>
            {legal.supportEmail ? (
              <>
                {' '}or email <a href={`mailto:${legal.supportEmail}`} className="text-secondary hover:underline">{legal.supportEmail}</a>
              </>
            ) : null}
            .
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/signup" className="btn-primary px-8 py-3">Analyze a video free</Link>
            <Link to="/pricing" className="px-8 py-3 rounded-full border border-gray-600 text-white hover:border-gray-400 transition-colors">See pricing</Link>
          </div>
        </section>
      </div>
    </PreLoginPage>
  );
}

export default About;
