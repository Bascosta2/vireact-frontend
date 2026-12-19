import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import UserPage from '@/components/Layout/UserPage';
import { ArrowUp, ChevronLeft, Loader2, Play } from 'lucide-react';
import type { SeekableVideoPlayerHandle } from '@/components/domain/SeekableVideoPlayer';
import { CoachMessage } from './CoachMessage';
import { WorkspaceHeader } from './WorkspaceHeader';
import { Report } from './Report';
import {
    getUserVideos,
    markAnalysisViewed,
    getVideoById,
    getVideoFeedback,
    getVideoStatus,
    type Video,
} from '@/api/video';
import type { FrameFeedback, ScriptRewrite } from '@/types/video-feedback';
import FeedbackFixCard, { ScriptRewriteCard } from '@/components/domain/FeedbackFixCard';
import { getChatMessages, sendChatMessage, type Message } from '@/api/chat';
import { useUser } from '@/redux/hooks/use-user';
import { useSubscription } from '@/redux/hooks/use-subscription';
import { isLimitError, limitPath } from '@/lib/plan-limits';
import { completedVideos, rememberLastVideo } from '@/lib/video-hub';
import { CHAT_WELCOME_MESSAGES, ANALYSIS_STATUS } from '@/constants';
import { ErrorNotification } from '@/utils/toast';
import { videoName } from '@/lib/video-file';
import type { VideoViewId } from '@/lib/app-nav';
import { rememberRecent } from '@/lib/recent-items';
import ScriptSuggestions from '@/components/domain/ScriptSuggestions';

const questions = ['Fix my hook', 'What to cut?', 'TikTok vs Reels?', 'My pacing?'];

function Chat() {
    const { videoId, view } = useParams<{ videoId: string; view?: string }>();
    const navigate = useNavigate();
    const { name } = useUser();
    const {
        plan: reportSubscriptionPlan,
        chatMessagesUsedThisPeriod,
        chatMessagesPerMonthLimit,
        lastFetchedAt: subscriptionFetchedAt,
        refetch: refetchSubscription,
    } = useSubscription();
    const chatMessagesLeft =
        subscriptionFetchedAt != null && chatMessagesPerMonthLimit != null
            ? Math.max(0, chatMessagesPerMonthLimit - (chatMessagesUsedThisPeriod ?? 0))
            : null;
    const [video, setVideo] = useState<Video | null>(null);
    /** Analysed videos, newest first, for the switcher in the header. */
    const [videoOptions, setVideoOptions] = useState<Video[]>([]);
    // The list entry carries the automatic name (first spoken words) that the full video does not.
    const listEntry = video ? videoOptions.find((o) => o._id === video._id) : undefined;
    const displayName = video ? videoName({ ...video, autoTitle: listEntry?.autoTitle }) : '';
    // Shortcuts in the sidebar, Home and the command bar: what was opened last.
    useEffect(() => {
        if (!video?._id || !displayName) return;
        rememberRecent({ id: `video-${video._id}`, title: displayName, href: `/videos/${video._id}` });
    }, [video?._id, displayName]);
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputText, setInputText] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const [isLoadingMessages, setIsLoadingMessages] = useState(false);
    const [chipsVisible, setChipsVisible] = useState(true);
    const [timestampFeedbackList, setTimestampFeedbackList] = useState<FrameFeedback[]>([]);
    const [scriptRewriteList, setScriptRewriteList] = useState<ScriptRewrite[]>([]);
    /** Ids cited by the most recent chat reply, highlighted in the report. */
    const [citedFeedbackIds, setCitedFeedbackIds] = useState<string[]>([]);
    const playerRef = useRef<SeekableVideoPlayerHandle>(null);
    const [analysisErrorSummary, setAnalysisErrorSummary] = useState<string | null>(null);
    const activeTab: VideoViewId = view === 'coach' || view === 'scripts' ? view : 'report';
    const pendingSeek = useRef<number | null>(null);
    const seek = (seconds: number) => {
        playerRef.current?.seekTo(seconds);
        document.getElementById('report-video')?.scrollIntoView({ block: 'nearest' });
    };
    // A script or coach timestamp may be clicked before the report player is mounted.
    useEffect(() => {
        if (activeTab !== 'report' || pendingSeek.current == null || isLoading || isLoadingMessages) return;
        // Let route-driven loading settle before consuming the requested timestamp.
        const frame = requestAnimationFrame(() => {
            if (!playerRef.current || pendingSeek.current == null) return;
            seek(pendingSeek.current);
            pendingSeek.current = null;
        });
        return () => cancelAnimationFrame(frame);
    }, [activeTab, isLoading, isLoadingMessages]);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const prevAnalysisStatusForPollRef = useRef<string | null>(null);
    /** Latest video, for the status poll to merge into without restarting on every update. */
    const latestVideoRef = useRef<Video | null>(null);
    latestVideoRef.current = video;

    // Reset state when videoId changes
    useEffect(() => {
        setMessages([]);
        setInputText('');
        setChipsVisible(true);
        pendingSeek.current = null;
        setAnalysisErrorSummary(null);
        prevAnalysisStatusForPollRef.current = null;
    }, [videoId]);

    // Fetch video data
    useEffect(() => {
        const fetchVideo = async () => {
            if (!videoId) {
                navigate('/videos');
                return;
            }

            setIsLoading(true);
            try {
                const videos = await getUserVideos();
                const foundVideo = videos.find((v) => v._id === videoId);

                if (!foundVideo) {
                    navigate('/videos');
                    return;
                }

                setVideo(foundVideo);
                setVideoOptions(completedVideos(videos));
                rememberLastVideo(foundVideo._id);
                prevAnalysisStatusForPollRef.current = foundVideo.analysisStatus;

                if (foundVideo.analysisStatus === ANALYSIS_STATUS.FAILED) {
                    const fromList =
                        typeof foundVideo.errorSummary === 'string' && foundVideo.errorSummary.trim().length > 0
                            ? foundVideo.errorSummary.trim()
                            : '';
                    if (fromList) {
                        setAnalysisErrorSummary(fromList);
                    } else {
                        try {
                            const st = await getVideoStatus(videoId);
                            const s = st.errorSummary;
                            setAnalysisErrorSummary(
                                typeof s === 'string' && s.trim().length > 0 ? s.trim() : null
                            );
                        } catch {
                            setAnalysisErrorSummary(null);
                        }
                    }
                } else {
                    setAnalysisErrorSummary(null);
                }

                const isPendingOrProcessing =
                    foundVideo.analysisStatus === ANALYSIS_STATUS.PENDING ||
                    foundVideo.analysisStatus === ANALYSIS_STATUS.QUEUED ||
                    foundVideo.analysisStatus === ANALYSIS_STATUS.PROCESSING;

                if (!isPendingOrProcessing && foundVideo.analysisStatus === ANALYSIS_STATUS.COMPLETED) {
                    try {
                        const fullVideo = await getVideoById(videoId);
                        setVideo(fullVideo);
                        prevAnalysisStatusForPollRef.current = fullVideo.analysisStatus;
                        try {
                            const fb = await getVideoFeedback(videoId);
                            setTimestampFeedbackList(fb.feedback ?? []);
                            setScriptRewriteList(fb.scriptRewrites ?? []);
                        } catch {
                            setTimestampFeedbackList([]);
                            setScriptRewriteList([]);
                        }
                    } catch {
                        // keep list video if single fetch fails
                    }
                }

                if (isPendingOrProcessing) {
                    setIsLoading(false);
                    return;
                }

                if (foundVideo.analysisStatus === ANALYSIS_STATUS.COMPLETED && !foundVideo.isAnalysisReady) {
                    try {
                        await markAnalysisViewed(videoId);
                    } catch (error) {
                        console.error('Failed to mark analysis as viewed:', error);
                    }
                }

                setIsLoadingMessages(true);
                try {
                    const existingMessages = await getChatMessages(videoId);
                    if (existingMessages && existingMessages.length > 0) {
                        const formattedMessages: Message[] = existingMessages.map((msg, idx) => ({
                            id: msg._id || `msg-${idx}`,
                            text: msg.text,
                            isUser: msg.isUser,
                            createdAt: msg.createdAt,
                            feedbackRefs: msg.feedbackRefs,
                            fixes: msg.fixes,
                            scriptRewrites: msg.scriptRewrites,
                            coverage: msg.coverage,
                        }));
                        setMessages(formattedMessages);
                    } else {
                        const randomWelcome = CHAT_WELCOME_MESSAGES[
                            Math.floor(Math.random() * CHAT_WELCOME_MESSAGES.length)
                        ](name || 'there');
                        setMessages([
                            {
                                id: 'welcome',
                                text: randomWelcome,
                                isUser: false,
                            },
                        ]);
                    }
                } catch (error) {
                    console.error('Failed to fetch chat messages:', error);
                    const randomWelcome = CHAT_WELCOME_MESSAGES[
                        Math.floor(Math.random() * CHAT_WELCOME_MESSAGES.length)
                    ](name || 'there');
                    setMessages([
                        {
                            id: 'welcome',
                            text: randomWelcome,
                            isUser: false,
                        },
                    ]);
                } finally {
                    setIsLoadingMessages(false);
                }
            } catch (error) {
                console.error('Failed to fetch video:', error);
                navigate('/videos');
            } finally {
                setIsLoading(false);
            }
        };

        fetchVideo();
    }, [videoId, navigate, name]);

    // When viewing a video that is pending/processing, poll until analysis completes
    useEffect(() => {
        if (!videoId || !video) return;
        const isPending =
            video.analysisStatus === ANALYSIS_STATUS.PENDING ||
            video.analysisStatus === ANALYSIS_STATUS.QUEUED ||
            video.analysisStatus === ANALYSIS_STATUS.PROCESSING;
        if (!isPending) return;

        const interval = setInterval(async () => {
            try {
                // Status only (light): the full video is loaded once the analysis completes, below.
                const videos = await getUserVideos({ summary: true });
                const summary = videos.find((v) => v._id === videoId);
                if (!summary) return;
                const prevStatus = prevAnalysisStatusForPollRef.current;
                const current = latestVideoRef.current;
                const found = current && current._id === summary._id ? { ...current, ...summary } : summary;
                setVideo(found);
                if (
                    found.analysisStatus === ANALYSIS_STATUS.FAILED &&
                    (prevStatus === ANALYSIS_STATUS.PENDING ||
                        prevStatus === ANALYSIS_STATUS.QUEUED ||
                        prevStatus === ANALYSIS_STATUS.PROCESSING)
                ) {
                    try {
                        const st = await getVideoStatus(videoId);
                        const s = st.errorSummary;
                        setAnalysisErrorSummary(
                            typeof s === 'string' && s.trim().length > 0 ? s.trim() : null
                        );
                    } catch {
                        setAnalysisErrorSummary(null);
                    }
                }
                prevAnalysisStatusForPollRef.current = found.analysisStatus;
                if (found.analysisStatus === ANALYSIS_STATUS.COMPLETED) {
                    setAnalysisErrorSummary(null);
                    try {
                        const fullVideo = await getVideoById(videoId);
                        setVideo(fullVideo);
                        prevAnalysisStatusForPollRef.current = fullVideo.analysisStatus;
                        try {
                            const fb = await getVideoFeedback(videoId);
                            setTimestampFeedbackList(fb.feedback ?? []);
                            setScriptRewriteList(fb.scriptRewrites ?? []);
                        } catch {
                            setTimestampFeedbackList([]);
                            setScriptRewriteList([]);
                        }
                    } catch {
                        setVideo(found);
                    }
                    if (!found.isAnalysisReady) {
                        try {
                            await markAnalysisViewed(videoId);
                        } catch (e) {
                            console.error('Failed to mark analysis as viewed:', e);
                        }
                    }
                    setIsLoadingMessages(true);
                    try {
                        const existingMessages = await getChatMessages(videoId);
                        if (existingMessages && existingMessages.length > 0) {
                            const formatted: Message[] = existingMessages.map((msg, idx) => ({
                                id: msg._id || `msg-${idx}`,
                                text: msg.text,
                                isUser: msg.isUser,
                                createdAt: msg.createdAt,
                                feedbackRefs: msg.feedbackRefs,
                                fixes: msg.fixes,
                                scriptRewrites: msg.scriptRewrites,
                                coverage: msg.coverage,
                            }));
                            setMessages(formatted);
                        } else {
                            const randomWelcome = CHAT_WELCOME_MESSAGES[
                                Math.floor(Math.random() * CHAT_WELCOME_MESSAGES.length)
                            ](name || 'there');
                            setMessages([{ id: 'welcome', text: randomWelcome, isUser: false }]);
                        }
                    } catch (e) {
                        console.error('Failed to fetch chat messages:', e);
                        const randomWelcome = CHAT_WELCOME_MESSAGES[
                            Math.floor(Math.random() * CHAT_WELCOME_MESSAGES.length)
                        ](name || 'there');
                        setMessages([{ id: 'welcome', text: randomWelcome, isUser: false }]);
                    } finally {
                        setIsLoadingMessages(false);
                    }
                }
            } catch (e) {
                console.error('Poll video status:', e);
            }
        }, 5000);
        return () => clearInterval(interval);
    }, [videoId, video?.analysisStatus, name]);

    // Auto-scroll to bottom when messages change
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ block: 'nearest' });
    }, [messages, activeTab, isLoading, isLoadingMessages]);

    const handleSendMessage = useCallback(
        async (overrideText?: string) => {
            const messageText =
                overrideText !== undefined && overrideText !== ''
                    ? overrideText.trim()
                    : inputText.trim();
            if (!messageText || isSending || !videoId) return;
            // Out of coach messages: go to the free trial offer instead of sending a request that will be refused.
            if (chatMessagesLeft === 0) {
                navigate(limitPath('chat'));
                return;
            }
            if (overrideText === undefined) setInputText('');

            setIsSending(true);

            const tempUserMessage: Message = {
                id: `temp-${Date.now()}`,
                text: messageText,
                isUser: true,
            };

            setMessages((prev) => [...prev, tempUserMessage]);

            try {
                const response = await sendChatMessage(videoId, messageText);

                setMessages((prev) => {
                    const updated = prev.filter((msg) => msg.id !== tempUserMessage.id);
                    updated.push({
                        id: response.userMessage._id || `user-${Date.now()}`,
                        text: response.userMessage.text,
                        isUser: response.userMessage.isUser,
                        createdAt: response.userMessage.createdAt,
                    });
                    updated.push({
                        id: response.aiMessage._id || `ai-${Date.now()}`,
                        text: response.aiMessage.text,
                        isUser: response.aiMessage.isUser,
                        createdAt: response.aiMessage.createdAt,
                        feedbackRefs: response.aiMessage.feedbackRefs,
                        fixes: response.aiMessage.fixes,
                        scriptRewrites: response.aiMessage.scriptRewrites,
                        coverage: response.aiMessage.coverage,
                    });
                    return updated;
                });

                // Highlight the report items this reply cited.
                setCitedFeedbackIds(response.aiMessage.feedbackRefs ?? []);
                // Keep the "messages left" count current.
                void refetchSubscription();
            } catch (error: unknown) {
                const err = error as { response?: { data?: { message?: string }; status?: number } };
                console.error('Failed to send message:', error);
                const errorMessage =
                    err?.response?.data?.message || 'Failed to send message. Please try again.';
                if (isLimitError(error)) {
                    void refetchSubscription();
                    navigate(limitPath('chat'));
                } else {
                    ErrorNotification(errorMessage);
                }
                setMessages((prev) => prev.filter((msg) => msg.id !== tempUserMessage.id));
            } finally {
                setIsSending(false);
            }
        },
        [inputText, isSending, videoId, chatMessagesLeft, navigate, refetchSubscription]
    );

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent<HTMLInputElement>) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
            }
        },
        [handleSendMessage]
    );

    const handleChipClick = useCallback(
        (chip: string) => {
            setChipsVisible(false);
            handleSendMessage(chip);
        },
        [handleSendMessage]
    );

    const formatTimestamp = useCallback((msg: Message) => {
        if (msg.createdAt) {
            try {
                const d = new Date(msg.createdAt);
                return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
            } catch {
                return '';
            }
        }
        return '';
    }, []);

    if (isLoading || !video) {
        return (
            <div className="app-root flex min-h-0 flex-1 items-center justify-center" role="status">
                <Loader2 className="h-8 w-8 text-fg-muted motion-safe:animate-spin" aria-hidden />
                <span className="sr-only">Loading your analysis</span>
            </div>
        );
    }

    const isAnalysisPending =
        video.analysisStatus === ANALYSIS_STATUS.PENDING ||
        video.analysisStatus === ANALYSIS_STATUS.QUEUED ||
        video.analysisStatus === ANALYSIS_STATUS.PROCESSING;
    const isAnalysisFailed = video.analysisStatus === ANALYSIS_STATUS.FAILED;

    if (isAnalysisPending) {
        return (
            <div className="app-root flex flex-1 flex-col items-center justify-center px-4 py-8">
                <div className="app-panel w-full max-w-md p-6 text-center">
                    <Loader2 className="mx-auto mb-4 motion-safe:animate-spin" aria-hidden />
                    <h2 className="text-xl font-semibold text-fg">Analysis in progress</h2>
                    <p className="mt-2 text-sm text-fg-muted">
                        Your video is being analyzed. This usually takes a few minutes.
                    </p>
                    <p className="mt-1 text-sm text-fg-subtle">
                        You can wait here or go back to the library and we’ll refresh automatically.
                    </p>
                    <button
                        type="button"
                        onClick={() => navigate('/videos')}
                        className="app-focus app-primary mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-semibold"
                    >
                        <ChevronLeft className="h-4 w-4" aria-hidden />
                        Back to Library
                    </button>
                </div>
            </div>
        );
    }

    if (isAnalysisFailed) {
        const failedDetail =
            (analysisErrorSummary && analysisErrorSummary.trim().length > 0
                ? analysisErrorSummary.trim()
                : null) ||
            (typeof video.errorSummary === 'string' && video.errorSummary.trim().length > 0
                ? video.errorSummary.trim()
                : null);
        return (
            <div className="app-root flex flex-1 flex-col items-center justify-center px-4 py-8">
                <div className="app-panel w-full max-w-md p-6 text-center">
                    <p className="font-semibold text-danger">Analysis failed for this video.</p>
                    {failedDetail ? (
                        <p className="mt-2 text-xs leading-snug text-danger/90">{failedDetail}</p>
                    ) : null}
                    <p className="mt-3 text-sm text-fg-muted">You can try re-analyzing from the library.</p>
                    <button
                        type="button"
                        onClick={() => navigate('/videos')}
                        className="app-focus app-primary mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-semibold"
                    >
                        <ChevronLeft className="h-4 w-4" aria-hidden />
                        Back to Library
                    </button>
                </div>
            </div>
        );
    }

    if (isLoadingMessages) {
        return (
            <div className="app-root flex min-h-0 flex-1 items-center justify-center" role="status">
                <Loader2 className="h-8 w-8 text-fg-muted motion-safe:animate-spin" aria-hidden />
                <span className="sr-only">Loading your chat</span>
            </div>
        );
    }

    function formatSecondsToMmSs(seconds: number): string {
        const s = Math.max(0, Math.floor(seconds));
        const m = Math.floor(s / 60);
        const r = s % 60;
        return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    }

    const onSeek = video.streamUrl ? (seconds: number) => {
        if (activeTab === 'report') seek(seconds);
        else {
            pendingSeek.current = seconds;
            navigate(`/videos/${video._id}`);
        }
    } : undefined;

    return (
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <WorkspaceHeader video={{ ...video, autoTitle: listEntry?.autoTitle }} videos={videoOptions} view={activeTab} />
            {activeTab === 'report' && (
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                    <Report video={video} feedback={timestampFeedbackList} rewrites={scriptRewriteList}
                        cited={citedFeedbackIds} playerRef={playerRef} onSeek={onSeek}
                        onRenamed={title => setVideo(v => v ? { ...v, title } : v)} />
                </div>
            )}
            {activeTab === 'scripts' && (
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 md:px-6">
                    <ScriptSuggestions videoId={video._id} onSeek={onSeek} />
                </div>
            )}
            {activeTab === 'coach' && (
                <section aria-label="Video coach" className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col overflow-y-auto px-3 md:px-6">
                    <div role="log" aria-label="Conversation" className="min-h-24 flex-1 divide-y divide-line overflow-y-auto [overflow-wrap:anywhere]">
                        {messages.map((message, index) => (
                            <article key={message.id ?? index} className="py-4">
                                <div className="app-label mb-1 flex items-center gap-3">
                                    <span className="font-semibold">{message.isUser ? 'You' : 'Coach'}</span>
                                    {message.createdAt && <time>{formatTimestamp(message)}</time>}
                                </div>
                                {message.isUser ? <p className="app-reading whitespace-pre-wrap">{message.text}</p> : (
                                    <>
                                        <CoachMessage text={message.text} />
                                        {message.fixes?.map(item => <FeedbackFixCard key={item.id} item={item} onSeek={onSeek} />)}
                                        {message.scriptRewrites?.map(rewrite => <ScriptRewriteCard key={rewrite.lineId} rewrite={rewrite} onSeek={onSeek} />)}
                                        {message.feedbackRefs?.map(ref => {
                                            const seconds = timestampFeedbackList.find(item => item.id === ref)?.tStart
                                                ?? scriptRewriteList.find(item => item.lineId === ref)?.timestamp;
                                            if (seconds == null) return null;
                                            return (
                                                <button key={ref} type="button" className="app-quiet tabular mt-2 mr-2 inline-flex min-h-8 items-center gap-1 px-2 text-xs"
                                                    onClick={() => {
                                                        setCitedFeedbackIds([ref]);
                                                        if (onSeek) onSeek(seconds);
                                                        else navigate(`/videos/${video._id}`);
                                                    }}>
                                                    <Play aria-hidden />Show in report · {formatSecondsToMmSs(seconds)}
                                                </button>
                                            );
                                        })}
                                    </>
                                )}
                            </article>
                        ))}
                        {isSending && <p role="status" className="flex items-center gap-2 py-3 text-fg-muted"><Loader2 aria-hidden className="motion-safe:animate-spin" />Coach is typing…</p>}
                        <div ref={messagesEndRef} />
                    </div>
                    <div className="shrink-0 border-t border-line py-3">
                        {chipsVisible && !messages.some(m => m.isUser) && (
                            <div className="mb-2 flex flex-wrap gap-2">
                                {questions.map(question => (
                                    <button key={question} type="button" className="app-quiet min-h-8 px-3" onClick={() => handleChipClick(question)}>{question}</button>
                                ))}
                            </div>
                        )}
                        <div className="flex items-center gap-2">
                            <input ref={inputRef} type="text" value={inputText} onChange={e => setInputText(e.target.value)}
                                onKeyDown={handleKeyDown} placeholder="Ask about this video…" aria-label="Message the video coach"
                                className="app-input h-11 min-w-0 flex-1 text-base" />
                            <button type="button" onClick={() => handleSendMessage()} disabled={!inputText.trim() || isSending}
                                aria-label="Send message" className="app-primary flex size-11 items-center justify-center rounded disabled:opacity-50">
                                <ArrowUp aria-hidden />
                            </button>
                        </div>
                        {chatMessagesLeft != null && chatMessagesPerMonthLimit != null && (reportSubscriptionPlan === 'free' || chatMessagesLeft <= 3) && (
                            <p className="tabular mt-2 text-xs text-fg-muted" aria-live="polite">
                                {chatMessagesLeft === 0
                                    ? `You've used all ${chatMessagesPerMonthLimit} coach messages this month.`
                                    : `${chatMessagesLeft} of ${chatMessagesPerMonthLimit} coach messages left this month.`}{' '}
                                <Link to={limitPath('chat')} className="font-medium underline">Get more</Link>
                            </p>
                        )}
                    </div>
                </section>
            )}
        </div>
    );
}

/** Keep the workspace header in view while each tab scrolls within the app shell. */
function VideoPage() {
    return (
        <UserPage showMobileTopBar={false} mainClassName="flex flex-col overflow-y-hidden">
            <Chat />
        </UserPage>
    );
}

export default VideoPage;
