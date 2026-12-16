import type { IconType } from 'react-icons';
import type { FooterSection } from '@/types/footer';

export const footerSections: FooterSection[] = [
    {
        title: 'COMPANY',
        links: [
            { label: 'About Us', href: '/about' },
            { label: 'Contact Us', href: '/contact' },
            { label: 'Pricing', href: '/pricing' },
            { label: 'FAQs', href: '/frequently-asked-questions' }
        ]
    },
    {
        title: 'PRODUCT',
        links: [
            { label: 'Viral Predictor', href: '/features/viral-predictor' },
            { label: 'Hook Analyzer', href: '/features/hook-analyzer' },
            { label: 'Case Studies', href: '/case-studies' },
            { label: 'Free Viral Hooks Guide', href: '/viral-hooks' }
        ]
    },
    {
        title: 'TRUST & LEGAL',
        links: [
            { label: 'Terms and Conditions', href: '/terms-and-conditions' },
            { label: 'Privacy Policy', href: '/privacy-policy' },
            { label: 'Terms Of Services', href: '/terms-of-services' },
            { label: 'Cookies Preferences', href: '/cookies-preferences' },
            { label: 'Accessibility Statement', href: '/accessibility-statement' }
        ]
    }
];

/**
 * OWNER: add Vireact's real profiles here as full URLs, e.g.
 * { icon: SiTiktok, href: 'https://www.tiktok.com/@yourhandle', label: 'TikTok' }.
 * The icon row stays hidden while this list is empty (the old entries pointed at pages that do not exist).
 */
export const socialLinks: { icon: IconType; href: string; label: string }[] = [];
