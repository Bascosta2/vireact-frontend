import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { legal } from '@/content/legal';

/** Shared building blocks for the Trust & Legal pages, so they all read and link the same way. */

export const H2 = ({ id, children }: { id: string; children: ReactNode }) => (
    <h2 id={id} className="text-xl sm:text-2xl font-semibold text-white mt-10 mb-4 scroll-mt-24">{children}</h2>
);

export const H3 = ({ children }: { children: ReactNode }) => <h3 className="text-lg font-semibold text-white mt-6 mb-2">{children}</h3>;

export const List = ({ children }: { children: ReactNode }) => <ul className="list-disc pl-6 space-y-2">{children}</ul>;

export const A = ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-secondary hover:underline break-words">{children}</a>
);

export const In = ({ to, children }: { to: string; children: ReactNode }) => (
    <Link to={to} className="text-secondary hover:underline">{children}</Link>
);

export type ReachTopic = 'support' | 'billing' | 'privacy' | 'copyright' | 'other';

/** How to reach us: the support inbox when one is set, otherwise the contact form opened on the right topic. */
export const Reach = ({ topic = 'other', children = 'our contact form' }: { topic?: ReachTopic; children?: ReactNode }) =>
    legal.supportEmail ? (
        <a href={`mailto:${legal.supportEmail}`} className="text-secondary hover:underline">{legal.supportEmail}</a>
    ) : (
        <In to={`${legal.contactPath}?topic=${topic}`}>{children}</In>
    );

export const Updated = ({ date }: { date: string }) => <p className="text-sm text-gray-400 -mt-4">Last updated: {date}</p>;

export const Short = ({ children }: { children: ReactNode }) => (
    <div className="rounded-xl border border-gray-800 bg-white/[0.02] p-5 text-base">
        <p className="font-semibold text-white mb-2">The short version</p>
        {children}
    </div>
);

export function Contents({ sections }: { sections: readonly (readonly [string, string])[] }) {
    return (
        <nav aria-label="Sections" className="rounded-xl border border-gray-800 bg-white/[0.02] p-5 text-base">
            <p className="font-semibold text-white mb-2">Contents</p>
            <ol className="list-decimal pl-6 grid sm:grid-cols-2 gap-x-6 gap-y-1">
                {sections.map(([id, label]) => (
                    <li key={id}><a href={`#${id}`} className="text-gray-300 hover:text-white hover:underline">{label}</a></li>
                ))}
            </ol>
        </nav>
    );
}
