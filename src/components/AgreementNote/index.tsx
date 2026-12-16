import { Link } from 'react-router-dom';
import { legalPaths } from '@/content/legal';

interface AgreementNoteProps {
    /** What the person is about to do, e.g. "creating an account" or "starting a trial". */
    action?: string;
    className?: string;
}

/**
 * The "you agree to the Terms" line shown next to every button that creates an account or starts a paid plan,
 * so the Terms are presented before people accept them.
 */
function AgreementNote({ action = 'continuing', className = '' }: AgreementNoteProps) {
    return (
        <p className={`text-xs leading-relaxed text-gray-400 ${className}`}>
            By {action}, you agree to Vireact's{' '}
            <Link to={legalPaths.terms} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-white">Terms of Service</Link>
            {' '}and confirm you have read the{' '}
            <Link to={legalPaths.privacy} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-white">Privacy Policy</Link>.
        </p>
    );
}

export default AgreementNote;
