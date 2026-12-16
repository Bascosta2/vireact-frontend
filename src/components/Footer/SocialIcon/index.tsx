import type { SocialIcon as SocialIconType } from "@/types/footer";

/** Social profiles live on other sites, so this is a plain external link (a router link would make https URLs relative). */
export const SocialIcon: React.FC<SocialIconType> = ({ icon: Icon, href, label }) => (
    <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center w-6 h-6 text-white hover:text-gray-300 transition-colors duration-200"
        aria-label={label}
    >
        <Icon className="w-6 h-6" />
    </a>
);
