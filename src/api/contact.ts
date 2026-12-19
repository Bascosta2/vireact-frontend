import Axios from '@/api';

export type ContactTopic = 'support' | 'billing' | 'feedback' | 'partnership' | 'press' | 'privacy' | 'copyright' | 'other';

export interface ContactPayload {
  name: string;
  email: string;
  topic: ContactTopic;
  message: string;
  /** Honeypot: hidden from people, left empty. */
  website: string;
}

export async function sendContactMessage(payload: ContactPayload): Promise<void> {
  await Axios.post('/contact', payload);
}
