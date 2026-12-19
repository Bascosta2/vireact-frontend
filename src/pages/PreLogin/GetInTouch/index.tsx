import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Formik, Form, Field } from 'formik';
import * as Yup from 'yup';
import axios from 'axios';
import PreLoginPage from '@/components/Layout/PreLoginPage';
import SectionHeader from '@/components/SectionHeader';
import TextField from '@/components/FormikFields/TextField';
import TextArea from '@/components/FormikFields/TextArea';
import Dropdown from '@/components/FormikFields/Dropdown';
import { IoSparkles, IoMail, IoHelpCircle, IoShieldCheckmark, IoCheckmarkCircle } from 'react-icons/io5';
import { sendContactMessage, type ContactPayload, type ContactTopic } from '@/api/contact';
import { legal } from '@/content/legal';

const MESSAGE_MAX = 4000;

const ContactFormSchema = Yup.object().shape({
  name: Yup.string().trim().max(100, 'Keep your name under 100 characters').required('Your name is required'),
  email: Yup.string().trim().email('Enter a valid email address').required('We need your email to reply'),
  topic: Yup.string().required('Pick what this is about'),
  message: Yup.string()
    .trim()
    .min(10, 'Tell us a little more (at least 10 characters)')
    .max(MESSAGE_MAX, `Keep it under ${MESSAGE_MAX.toLocaleString()} characters`)
    .required('Write your message'),
});

const blankForm: ContactPayload = { name: '', email: '', topic: '' as ContactTopic, message: '', website: '' };

const topicOptions: { value: ContactTopic; label: string }[] = [
  { value: 'support', label: 'Help with my account or a video' },
  { value: 'billing', label: 'Billing and plans' },
  { value: 'feedback', label: 'Feedback or a feature idea' },
  { value: 'partnership', label: 'Partnership' },
  { value: 'press', label: 'Press' },
  { value: 'privacy', label: 'Privacy or data request' },
  { value: 'copyright', label: 'Copyright notice' },
  { value: 'other', label: 'Something else' },
];

const errorText = (err: unknown) => {
  if (axios.isAxiosError(err)) {
    if (err.response?.status === 429) return 'Too many messages from your network. Please try again in an hour.';
    const msg = (err.response?.data as { message?: string } | undefined)?.message;
    if (err.response?.status === 400 && msg) return msg;
  }
  return legal.supportEmail
    ? `We couldn't send your message. Please try again, or email ${legal.supportEmail}.`
    : "We couldn't send your message. Please try again in a few minutes.";
};

function GetInTouch() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  // Links from the legal pages open the form on the right topic, e.g. /contact?topic=privacy.
  const [params] = useSearchParams();
  const askedTopic = params.get('topic');
  const initialValues: ContactPayload = topicOptions.some((o) => o.value === askedTopic)
    ? { ...blankForm, topic: askedTopic as ContactTopic }
    : blankForm;

  return (
    <PreLoginPage>
      <div className="container mx-auto px-4 max-w-6xl">
        <SectionHeader
          badge="Contact"
          title="Talk to the Vireact team"
          icon={<IoSparkles className="w-4 h-4 text-gray-400" />}
          className="pt-12"
        />

        <div className="grid lg:grid-cols-5 gap-8 lg:gap-12 mb-16">
          <aside className="lg:col-span-2 space-y-4">
            <div className="glassmorphism rounded-2xl p-6 sm:p-8 border border-gradient-primary">
              <div className="flex items-start gap-4">
                <span className="flex-shrink-0 w-11 h-11 bg-gradient-primary rounded-xl flex items-center justify-center">
                  <IoMail className="w-5 h-5 text-white" aria-hidden />
                </span>
                <div className="min-w-0">
                  {legal.supportEmail ? (
                    <>
                      <h2 className="text-lg font-semibold text-white">Email us</h2>
                      <a href={`mailto:${legal.supportEmail}`} className="text-secondary hover:underline break-all">
                        {legal.supportEmail}
                      </a>
                      <p className="text-gray-400 text-sm mt-1">A real person reads every message and replies by email.</p>
                    </>
                  ) : (
                    <>
                      <h2 className="text-lg font-semibold text-white">We reply by email</h2>
                      <p className="text-gray-400 text-sm mt-1">
                        A real person reads every message sent with this form and answers the email address you give us.
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="glassmorphism rounded-2xl p-6 sm:p-8 border border-gradient-primary">
              <div className="flex items-start gap-4">
                <span className="flex-shrink-0 w-11 h-11 bg-gradient-primary rounded-xl flex items-center justify-center">
                  <IoHelpCircle className="w-5 h-5 text-white" aria-hidden />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-white">Quick answers</h2>
                  <p className="text-gray-400 text-sm mt-1">
                    Plans, limits and how analysis works are covered in the{' '}
                    <Link to="/frequently-asked-questions" className="text-secondary hover:underline">FAQs</Link> and on{' '}
                    <Link to="/pricing" className="text-secondary hover:underline">Pricing</Link>.
                  </p>
                </div>
              </div>
            </div>

            <div className="glassmorphism rounded-2xl p-6 sm:p-8 border border-gradient-primary">
              <div className="flex items-start gap-4">
                <span className="flex-shrink-0 w-11 h-11 bg-gradient-primary rounded-xl flex items-center justify-center">
                  <IoShieldCheckmark className="w-5 h-5 text-white" aria-hidden />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-white">Your data</h2>
                  <p className="text-gray-400 text-sm mt-1">
                    To see, export or delete your data, pick “Privacy or data request” and give the email address on your
                    account; we answer to that address. Details are in our <Link to="/privacy-policy" className="text-secondary hover:underline">Privacy Policy</Link>.
                  </p>
                </div>
              </div>
            </div>
          </aside>

          <section className="lg:col-span-3 glassmorphism rounded-2xl p-6 sm:p-8 border border-gradient-primary" aria-live="polite">
            {sent ? (
              <div className="flex flex-col items-center text-center py-12 gap-4">
                <IoCheckmarkCircle className="w-14 h-14 text-green-400" aria-hidden />
                <h2 className="text-2xl font-bold text-white">Message sent</h2>
                <p className="text-gray-300 max-w-md">
                  Thanks for writing. We'll reply to the email you gave us. Check your spam folder if you don't see it.
                </p>
                <button type="button" className="text-secondary hover:underline mt-2" onClick={() => setSent(false)}>
                  Send another message
                </button>
              </div>
            ) : (
              <>
                <h2 className="text-2xl font-bold text-white mb-6">Send us a message</h2>
                <Formik
                  initialValues={initialValues}
                  validationSchema={ContactFormSchema}
                  onSubmit={async (values, { resetForm, setSubmitting }) => {
                    setError('');
                    try {
                      await sendContactMessage({ ...values, name: values.name.trim(), email: values.email.trim(), message: values.message.trim() });
                      resetForm();
                      setSent(true);
                    } catch (err) {
                      setError(errorText(err));
                    } finally {
                      setSubmitting(false);
                    }
                  }}
                >
                  {({ isSubmitting, values }) => (
                    <Form className="space-y-6 relative" noValidate>
                      <div className="grid md:grid-cols-2 gap-6">
                        <TextField field="name" label_text="Name" placeholder="Your name" required autoComplete="name" maxLength={100} />
                        <TextField field="email" label_text="Email" type="email" placeholder="you@example.com" required autoComplete="email" />
                      </div>
                      <Dropdown field="topic" label_text="What is this about?" placeholder="Choose a topic" options={topicOptions} required />
                      <TextArea
                        field="message"
                        label_text="Message"
                        placeholder="Tell us what's going on. For a problem with a video, include its name and what you expected to happen."
                        required
                        rows={7}
                        maxLength={MESSAGE_MAX}
                        helpText={`${values.message.length.toLocaleString()} / ${MESSAGE_MAX.toLocaleString()}`}
                      />
                      {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
                      <div className="absolute -left-[9999px] w-px h-px overflow-hidden" aria-hidden="true">
                        <label htmlFor="contact-website">Website</label>
                        <Field id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
                      </div>
                      {error && (
                        <p role="alert" className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3">
                          {error}
                        </p>
                      )}
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="btn-primary w-full py-4 text-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        {isSubmitting && <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden />}
                        {isSubmitting ? 'Sending…' : 'Send message'}
                      </button>
                    </Form>
                  )}
                </Formik>
              </>
            )}
          </section>
        </div>
      </div>
    </PreLoginPage>
  );
}

export default GetInTouch;
