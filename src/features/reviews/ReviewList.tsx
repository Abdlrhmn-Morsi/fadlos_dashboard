import './reviews.css';
import { detailPath } from '../../utils/detail-links';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { useCache } from '../../contexts/CacheContext';
import reviewsApi from './api/reviews.api';
import { useAuth } from '../../contexts/AuthContext';
import { UserRole } from '../../types/user-role';
import {
    Star,
    Loader2,
    MessageSquare,
    User,
    Calendar,
    Package,
    Quote,
    Flag,
    Trash2,
    AlertCircle,
    ShieldAlert,
    BadgeCheck,
    XCircle,
    Search,
    ShieldCheck,
} from 'lucide-react';
import clsx from 'clsx';
import { Pagination } from '../../components/common/Pagination';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { toast } from '../../utils/toast';

const ReviewList = () => {
    const { t } = useTranslation(['reviews', 'common']);
    const { isRTL, language } = useLanguage();
    const { user } = useAuth();
    const navigate = useNavigate();
    const { getCache, setCache, updateCacheItem, invalidateCache } = useCache();
    const [reviews, setReviews] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [type, setType] = useState<'store' | 'product'>('store');

    // Pagination State
    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [totalPages, setTotalPages] = useState(1);

    // Search State
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [totalItems, setTotalItems] = useState(0);

    // Reporting & Moderation State
    const [reportingId, setReportingId] = useState<string | null>(null);
    const [reportReason, setReportReason] = useState('');
    const [isSubmittingReport, setIsSubmittingReport] = useState(false);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    useEffect(() => {
        invalidateCache('reviews');
        fetchReviews();
    }, [type, page, debouncedSearch]);

    // Search Debounce
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
        }, 500);
        return () => clearTimeout(timer);
    }, [search]);

    // Reset to page 1 when type or search changes
    useEffect(() => {
        setPage(1);
    }, [type, debouncedSearch]);

    const fetchReviews = async () => {
        try {
            setLoading(true);
            setLoadFailed(false);
            const params: any = {
                type,
                page,
                limit,
                search: debouncedSearch || undefined,
            };

            // Check cache first
            const cacheKey = 'reviews';
            const cachedData = getCache<any>(cacheKey, params);
            if (cachedData) {
                if (cachedData.data) {
                    setReviews(cachedData.data);
                    if (cachedData.meta) {
                        setTotalPages(cachedData.meta.totalPages || 1);
                        setTotalItems(cachedData.meta.total || 0);
                    }
                } else if (Array.isArray(cachedData)) {
                    setReviews(cachedData);
                    setTotalPages(1);
                    setTotalItems(cachedData.length);
                }
                setLoading(false);
                return;
            }

            const response: any =
                await reviewsApi.getStoreManagementReviews(params);

            if (response && response.data) {
                setReviews(response.data);
                if (response.meta) {
                    setTotalPages(response.meta.totalPages || 1);
                    setTotalItems(response.meta.total || 0);
                }
                // Cache the response
                setCache(cacheKey, response, params);
            } else if (Array.isArray(response)) {
                setReviews(response);
                setTotalPages(1);
                setTotalItems(response.length);
                // Cache the response
                setCache(cacheKey, response, params);
            } else {
                setReviews([]);
                setTotalPages(1);
                setTotalItems(0);
            }
        } catch (error) {
            console.error('Failed to fetch reviews', error);
            setLoadFailed(true);
            setReviews([]);
            setTotalPages(1);
            setTotalItems(0);
        } finally {
            setLoading(false);
        }
    };
    const handleReport = async (reviewId: string) => {
        if (!reportReason.trim()) {
            toast.error(t('pleaseEnterReason'));
            return;
        }

        try {
            setIsSubmittingReport(true);
            const updatedReview = await reviewsApi.reportReview(
                reviewId,
                reportReason,
            );
            toast.success(t('reviewReportedSuccessfully'));

            // Update local state
            setReviews((prev) =>
                prev.map((r) =>
                    r.id === reviewId ? { ...r, ...updatedReview } : r,
                ),
            );

            // Update global cache to maintain consistency across filters/toggles
            updateCacheItem('reviews', reviewId, (old) => ({
                ...old,
                ...updatedReview,
            }));

            setReportingId(null);
            setReportReason('');
        } catch (error) {
            console.error('Failed to report review', error);
            toast.error(t('failedToReportReview'));
        } finally {
            setIsSubmittingReport(false);
        }
    };

    const handleUnreport = async (reviewId: string) => {
        try {
            setActionLoading(reviewId);
            const updatedReview = await reviewsApi.unreportReview(reviewId);
            toast.success(t('reviewUnreportedSuccessfully'));

            // Update local state
            setReviews((prev) =>
                prev.map((r) =>
                    r.id === reviewId ? { ...r, ...updatedReview } : r,
                ),
            );

            // Update global cache to maintain consistency across filters/toggles
            updateCacheItem('reviews', reviewId, (old) => ({
                ...old,
                ...updatedReview,
            }));
        } catch (error) {
            console.error('Failed to unreport review', error);
            toast.error(t('failedToUnreportReview'));
        } finally {
            setActionLoading(null);
        }
    };

    const handleDeactivate = async (reviewId: string) => {
        try {
            setActionLoading(reviewId);
            const updatedReview = await reviewsApi.updateReview(reviewId, {
                isActive: false,
            });
            toast.success(t('reviewDeactivatedSuccessfully'));

            // Update local state
            setReviews((prev) =>
                prev.map((r) =>
                    r.id === reviewId ? { ...r, ...updatedReview } : r,
                ),
            );

            // Update global cache to maintain consistency across filters/toggles
            updateCacheItem('reviews', reviewId, (old) => ({
                ...old,
                ...updatedReview,
            }));
        } catch (error) {
            console.error('Failed to deactivate review', error);
            toast.error(t('failedToDeactivateReview'));
        } finally {
            setActionLoading(null);
        }
    };

    const handleDelete = async (reviewId: string) => {
        if (!window.confirm(t('confirmDeleteReview'))) return;

        try {
            setActionLoading(reviewId);
            await reviewsApi.deleteReview(reviewId);
            toast.success(t('reviewDeletedSuccessfully'));

            // Invalidate cache to force fresh fetch and handle page shifts
            invalidateCache('reviews');
            fetchReviews();
        } catch (error) {
            console.error('Failed to delete review', error);
            toast.error(t('failedToDeleteReview'));
        } finally {
            setActionLoading(null);
        }
    };

    const renderStars = (rating: number) => {
        return (
            <div className="review-rating" role="img" aria-label={t('ratingOutOfFive', { rating })}>
                <strong dir="ltr" aria-hidden="true">{rating}<span> / 5</span></strong>
                {[...Array(5)].map((_, i) => (
                    <Star
                        key={i}
                        aria-hidden="true"
                        size={14}
                        className={clsx(
                            'transition-all duration-300',
                            i < rating
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-200 dark:text-slate-700',
                        )}
                    />
                ))}
            </div>
        );
    };

    return (
        <div className="workspace-page reviews-page">
            <header className="reviews-header">
                <h1 className="workspace-page-title">{t('title')}</h1>
                <p>{t('subtitle')}</p>
            </header>
            <div className="workspace-panel reviews-toolbar">
                <div className="reviews-types" role="group" aria-label={t('reviewType')}>
                    <button type="button" className="workspace-button" onClick={() => setType('store')}
                        aria-label={t('storeOverall')} aria-pressed={type === 'store'}>
                        <MessageSquare size={17} aria-hidden="true" />{t('storeOverall')}
                    </button>
                    <button type="button" className="workspace-button" onClick={() => setType('product')}
                        aria-label={t('specificProducts')} aria-pressed={type === 'product'}>
                        <Package size={17} aria-hidden="true" />{t('specificProducts')}
                    </button>
                </div>
                <div className="reviews-search">
                    <Search size={18} aria-hidden="true" />
                    <input type="search" className="workspace-input" value={search}
                        onChange={e => setSearch(e.target.value)} placeholder={t('searchPlaceholder')}
                        aria-label={t('searchPlaceholder')} />
                </div>
            </div>
            {!loading && !loadFailed && <p className="reviews-result" role="status">{t('showingReviews', { count: totalItems })}</p>}
            <div className="reviews-grid">
                {loading ? <LoadingSkeleton variant="section" className="col-span-full" /> : loadFailed ? (
                    <div role="alert" className="workspace-panel col-span-full p-6 space-y-4">
                        <p>{t('loadFailed')}</p>
                        <button type="button" className="workspace-button" onClick={fetchReviews}>{t('common:retry')}</button>
                    </div>
                ) : reviews.length === 0 ? (
                    <div className="workspace-panel reviews-empty">
                        <MessageSquare size={32} aria-hidden="true" />
                        <h2>{t(debouncedSearch ? 'noMatchingReviews' : type === 'store' ? 'emptyStoreTitle' : 'emptyProductTitle')}</h2>
                        <p>{t(debouncedSearch ? 'tryAnotherSearch' : 'emptyDescription')}</p>
                        {debouncedSearch && <button type="button" className="workspace-button" onClick={() => setSearch('')}>{t('clearSearch')}</button>}
                    </div>
                ) : (
                    reviews.map((review) => (
                        <article key={review.id} className="workspace-panel review-card">

                            {/* Reported Status Badge */}
                            {/* Reported Status Badge - Removed from top to avoid overlap */}

                            {reportingId === review.id ? (
                                <div className="p-6 bg-rose-50/30 dark:bg-rose-900/5 animate-fadeIn">
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className="p-2 bg-rose-500/10 rounded-lg text-rose-500">
                                            <Flag size={18} />
                                        </div>
                                        <h2 className="font-semibold text-lg text-slate-900 dark:text-white  tracking-tight">
                                            {t('reportingReview')}
                                        </h2>
                                    </div>
                                    <p className="text-slate-500 text-xs mb-4 font-medium leading-relaxed">
                                        {t('reportInstruction')}
                                    </p>
                                    <textarea
                                        autoFocus
                                        rows={5}
                                        value={reportReason}
                                        onChange={(e) =>
                                            setReportReason(e.target.value)
                                        }
                                        placeholder={t(
                                            'reportReasonPlaceholder',
                                        )}
                                        className="workspace-textarea w-full px-5 py-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-rose-500/10 focus:border-rose-500 outline-none transition-all font-semibold text-slate-900 dark:text-slate-100 mb-6 text-sm overflow-y-auto"
                                        aria-label={t(
                                            'reportReasonPlaceholder',
                                        )}
                                    />
                                    <div className="flex items-center gap-3">
                                        <button
                                            disabled={isSubmittingReport}
                                            onClick={() =>
                                                handleReport(review.id)
                                            }
                                            className="workspace-button flex-1 flex items-center justify-center gap-2 py-4 bg-rose-500 text-white font-semibold   text-xs rounded-xl shadow-none shadow-none hover:shadow-none transition-all disabled:opacity-50"
                                            aria-label={String(
                                                t('submitReport'),
                                            )}
                                        >
                                            {isSubmittingReport ? (
                                                <Loader2
                                                    size={16}
                                                    className="animate-spin"
                                                />
                                            ) : (
                                                <Flag size={16} />
                                            )}
                                            {t('submitReport')}
                                        </button>
                                        <button
                                            onClick={() => {
                                                setReportingId(null);
                                                setReportReason('');
                                            }}
                                            className="workspace-button px-8 py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-500 font-semibold   text-xs rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
                                            aria-label={String(
                                                t('common:cancel'),
                                            )}
                                        >
                                            {t('common:cancel')}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="review-card-body">
                                    <div
                                        className={clsx(
                                            'flex flex-col mb-4',
                                            isRTL
                                                ? 'items-start'
                                                : 'items-start',
                                        )}
                                    >
                                        <div className="flex items-center gap-2.5 w-full">
                                            <div className="w-9 h-9 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex items-center justify-center text-slate-500 overflow-hidden shrink-0">
                                                {review.customer
                                                    ?.profileImage ? (
                                                    <ImageWithFallback
                                                        src={
                                                            review.customer
                                                                .profileImage
                                                        }
                                                        alt={
                                                            review.customer
                                                                .name ||
                                                            'Customer'
                                                        }
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <User size={16} />
                                                )}
                                            </div>
                                            <div className="flex-1">
                                                <h2 className="workspace-card-title text-[13px] font-semibold text-slate-900 dark:text-white  tracking-tight leading-none mb-1">
                                                    {review.customer?.name ||
                                                        t('common:anonymous')}
                                                </h2>
                                                <div className="review-date">
                                                    <Calendar
                                                        size={9}
                                                        className="text-slate-500"
                                                    />
                                                    <span>
                                                        {new Date(
                                                            review.createdAt,
                                                        ).toLocaleDateString(
                                                            language,
                                                            {
                                                                numberingSystem: 'latn',
                                                                month: 'short',
                                                                day: 'numeric',
                                                                year: 'numeric',
                                                            },
                                                        )}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="mt-2">
                                            {renderStars(review.rating)}
                                        </div>
                                    </div>

                                    {review.product && (
                                        <div
                                            className={clsx(
                                                'flex mb-3',
                                                isRTL
                                                    ? 'justify-start'
                                                    : 'justify-start',
                                            )}
                                        >
                                            <button
                                                onClick={() =>
                                                    navigate(
                                                        detailPath('products', review.product),
                                                    )
                                                }
                                                className="workspace-button flex items-center gap-2 p-1.5 pr-3 bg-slate-50 dark:bg-slate-800/80 rounded-lg border border-slate-100 dark:border-slate-700/50 group/tag hover:border-primary/40 hover:bg-primary/5 transition-all"
                                            >
                                                <Package
                                                    size={11}
                                                    className="text-primary"
                                                />
                                                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-500  tracking-tight group-hover/tag:text-primary transition-colors">
                                                    {language === 'ar' &&
                                                    review.product.nameAr
                                                        ? review.product.nameAr
                                                        : review.product.name}
                                                </span>
                                            </button>
                                        </div>
                                    )}

                                    <blockquote className="review-comment">
                                        <p>{review.comment || t('noComment')}</p>
                                    </blockquote>

                                    {/* Moderator Notes Display */}
                                    {review.moderatorNotes && (
                                        <div className="mb-4 p-3 bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/30 rounded-xl animate-in fade-in slide-in-from-top-1">
                                            <div className="flex items-center gap-2 mb-1.5">
                                                <ShieldCheck
                                                    size={12}
                                                    className="text-emerald-500"
                                                />
                                                <span className="text-[11px] font-semibold text-emerald-500  ">
                                                    {t('adminNote')}
                                                </span>
                                            </div>
                                            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                                {review.moderatorNotes}
                                            </p>
                                        </div>
                                    )}

                                    {/* Reported Reason Display */}
                                    {review.isReported &&
                                        review.reportReason && (
                                            <div className="mb-4 p-3 bg-rose-50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-900/30 rounded-xl">
                                                <div className="flex items-center gap-2 mb-1.5">
                                                    <AlertCircle
                                                        size={12}
                                                        className="text-rose-500"
                                                    />
                                                    <span className="text-[11px] font-semibold text-rose-500  ">
                                                        {t('reportReason')}
                                                    </span>
                                                </div>
                                                <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                                                    {review.reportReason}
                                                </p>
                                            </div>
                                        )}

                                    <footer
                                        className={clsx(
                                            'review-card-footer flex flex-wrap items-center gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 mt-auto',
                                            isRTL
                                                ? 'justify-end'
                                                : 'justify-end',
                                        )}
                                    >
                                        <div className="flex items-center gap-4">
                                            {!review.isReported ? (
                                                <button
                                                    onClick={() =>
                                                        setReportingId(
                                                            review.id,
                                                        )
                                                    }
                                                    className="workspace-button flex items-center gap-2 px-4 py-2 text-[11px] font-semibold   text-slate-500 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/10 rounded-lg transition-all border border-transparent hover:border-rose-100 dark:hover:border-rose-900/30"
                                                    aria-label={String(
                                                        t('report'),
                                                    )}
                                                >
                                                    <Flag size={14} />
                                                    {t('report')}
                                                </button>
                                            ) : (
                                                <div className="flex items-center gap-3">
                                                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rose-500 text-white font-semibold text-[11px]   shadow-none shadow-none">
                                                        <ShieldAlert
                                                            size={12}
                                                        />
                                                        {t('reported')}
                                                    </div>

                                                    <button
                                                        disabled={
                                                            actionLoading ===
                                                            review.id
                                                        }
                                                        onClick={() =>
                                                            handleUnreport(
                                                                review.id,
                                                            )
                                                        }
                                                        className="workspace-button flex items-center gap-2 px-4 py-2 text-[11px] font-semibold   bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500 hover:text-white rounded-lg transition-all border border-emerald-200 dark:border-emerald-900/30 disabled:opacity-50"
                                                        aria-label={String(
                                                            t('unreport'),
                                                        )}
                                                    >
                                                        {actionLoading ===
                                                        review.id ? (
                                                            <Loader2
                                                                size={14}
                                                                className="animate-spin"
                                                            />
                                                        ) : (
                                                            <BadgeCheck
                                                                size={14}
                                                            />
                                                        )}
                                                        {t('unreport')}
                                                    </button>

                                                    {(user?.role ===
                                                        UserRole.SUPER_ADMIN ||
                                                        user?.role ===
                                                            UserRole.ADMIN) && (
                                                        <>
                                                            <button
                                                                disabled={
                                                                    actionLoading ===
                                                                    review.id
                                                                }
                                                                onClick={() =>
                                                                    handleDeactivate(
                                                                        review.id,
                                                                    )
                                                                }
                                                                className="workspace-button flex items-center gap-2 px-4 py-2 text-[11px] font-semibold   bg-yellow-500/10 text-yellow-600 hover:bg-yellow-500 hover:text-white rounded-lg transition-all border border-yellow-200 dark:border-yellow-900/30 disabled:opacity-50"
                                                                aria-label={String(
                                                                    t(
                                                                        'deactivate',
                                                                    ),
                                                                )}
                                                            >
                                                                {actionLoading ===
                                                                review.id ? (
                                                                    <Loader2
                                                                        size={
                                                                            14
                                                                        }
                                                                        className="animate-spin"
                                                                    />
                                                                ) : (
                                                                    <XCircle
                                                                        size={
                                                                            14
                                                                        }
                                                                    />
                                                                )}
                                                                {t(
                                                                    'deactivate',
                                                                )}
                                                            </button>
                                                            <button
                                                                disabled={
                                                                    actionLoading ===
                                                                    review.id
                                                                }
                                                                onClick={() =>
                                                                    handleDelete(
                                                                        review.id,
                                                                    )
                                                                }
                                                                className="workspace-button flex items-center gap-2 px-4 py-2 text-[11px] font-semibold   bg-rose-500/10 text-rose-600 hover:bg-rose-500 hover:text-white rounded-lg transition-all border border-rose-200 dark:border-rose-900/30 disabled:opacity-50"
                                                                aria-label={String(
                                                                    t('delete'),
                                                                )}
                                                            >
                                                                {actionLoading ===
                                                                review.id ? (
                                                                    <Loader2
                                                                        size={
                                                                            14
                                                                        }
                                                                        className="animate-spin"
                                                                    />
                                                                ) : (
                                                                    <Trash2
                                                                        size={
                                                                            14
                                                                        }
                                                                    />
                                                                )}
                                                                {t('delete')}
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </footer>
                                </div>
                            )}
                        </article>
                    ))
                )}
            </div>

            <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
                isLoading={loading}
            />
        </div>
    );
};

export default ReviewList;
