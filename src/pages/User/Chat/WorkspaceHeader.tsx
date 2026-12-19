import { Link, useNavigate } from 'react-router-dom';
import { ChartNoAxesColumn } from 'lucide-react';
import type { Video } from '@/api/video';
import { ScoreLabel } from '@/components/app/ScoreLabel';
import { VideoSwitcher } from '@/components/domain/VideoSwitcher';
import { VIDEO_VIEW_SUFFIX, type VideoViewId } from '@/lib/app-nav';
import { videoName } from '@/lib/video-file';
import { REPORT_SECTIONS } from './report-format';

const views = ['report', 'coach', 'scripts'] as const;

export function WorkspaceHeader({ video, videos, view }: {
    video: Video;
    videos: Video[];
    view: VideoViewId;
}) {
    const navigate = useNavigate();
    const name = videoName(video);
    return (
        <header className="app-edge-bottom relative z-20 shrink-0 px-3 pt-[env(safe-area-inset-top)] md:px-6">
            <div className="flex min-h-14 items-center gap-1.5 sm:gap-3">
                <Link to="/videos" className="inline-flex shrink-0 items-center text-fg-muted hover:text-fg">Library</Link>
                <span aria-hidden className="text-fg-subtle">/</span>
                {videos.length > 1 && videos.some(v => v._id === video._id) ? (
                    <div className="min-w-0">
                        <h1 className="sr-only">{name}</h1>
                        <VideoSwitcher current={video} videos={videos} onSelect={id => navigate(`/videos/${id}${VIDEO_VIEW_SUFFIX[view]}`)} />
                    </div>
                ) : <h1 className="app-title min-w-0 truncate" title={name}>{name}</h1>}
                {video.viralityScore != null && <ScoreLabel score={video.viralityScore} className="shrink-0" />}
                <Link to={`/analytics?tab=videos&log=${video._id}`} aria-label="Log views"
                    className="app-quiet ml-auto inline-flex h-8 shrink-0 items-center justify-center gap-2 px-2 sm:px-3">
                    <ChartNoAxesColumn aria-hidden /><span className="hidden sm:inline">Log views</span>
                </Link>
            </div>
            <div className="flex items-center justify-between gap-2">
                <nav aria-label="Video view" className="flex gap-3 sm:gap-6">
                    {views.map(tab => (
                        <Link key={tab} to={`/videos/${video._id}${VIDEO_VIEW_SUFFIX[tab]}`}
                            aria-current={view === tab ? 'page' : undefined}
                            className="inline-flex h-10 items-center border-b-2 border-transparent font-medium text-fg-muted hover:text-fg aria-[current=page]:border-fg aria-[current=page]:text-fg">
                            {tab === 'report' ? 'Report' : tab === 'coach' ? 'Coach' : 'Scripts'}
                        </Link>
                    ))}
                </nav>
                {view === 'report' && (
                    <select aria-label="Report sections" value="" className="app-quiet min-h-8 w-24 max-w-full px-1 text-sm sm:w-32 sm:px-2"
                        onChange={event => {
                            const section = document.getElementById(event.target.value);
                            section?.focus({ preventScroll: true });
                            section?.scrollIntoView({ block: 'start' });
                        }}>
                        <option value="" disabled>Sections</option>
                        {REPORT_SECTIONS.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                    </select>
                )}
            </div>
        </header>
    );
}
