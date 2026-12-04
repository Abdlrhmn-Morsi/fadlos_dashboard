import WorkspaceIconButton from '../../../components/ui/WorkspaceIconButton';
import WorkspaceTableScroll from '../../../components/ui/WorkspaceTableScroll';
import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
    CreditCard,
    Calendar,
    DollarSign,
    CheckCircle2,
    XCircle,
    RefreshCcw,
    Clock,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';
import clsx from 'clsx';
import { getBillingHistory } from '../api/subscriptions.api';
import { useLanguage } from '../../../contexts/LanguageContext';

interface BillingItem {
    id: string;
    plan: string;
    amount: number;
    currency: string;
    status: string;
    createdAt: string;
    paddleTransactionId?: string;
    billingCycle?: string;
    periodStart?: string;
    periodEnd?: string;
}

interface PaginationMeta {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
}

const ITEMS_PER_PAGE = 10;

const BillingHistory: React.FC = () => {
    const { t } = useTranslation(['subscriptions', 'common']);
    const { isRTL } = useLanguage();
    const [history, setHistory] = useState<BillingItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [meta, setMeta] = useState<PaginationMeta | null>(null);

    const fetchHistory = useCallback(async (pageNum: number) => {
        setLoading(true);
        try {
            const response = await getBillingHistory(pageNum, ITEMS_PER_PAGE);
            setHistory(response.data || []);
            setMeta(response.meta || null);
        } catch (error) {
            console.error('Failed to fetch billing history:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchHistory(page);
    }, [page, fetchHistory]);

    const handlePrevPage = () => {
        if (meta?.hasPreviousPage) setPage((p) => p - 1);
    };

    const handleNextPage = () => {
        if (meta?.hasNextPage) setPage((p) => p + 1);
    };

    const getStatusIcon = (status: string) => {
        switch (status.toLowerCase()) {
            case 'completed':
            case 'paid':
                return <CheckCircle2 size={16} className="text-emerald-500" />;
            case 'failed':
                return <XCircle size={16} className="text-rose-500" />;
            case 'refunded':
                return <RefreshCcw size={16} className="text-amber-500" />;
            default:
                return <Clock size={16} className="text-slate-500" />;
        }
    };

    const getStatusClass = (status: string) => {
        switch (status.toLowerCase()) {
            case 'completed':
            case 'paid':
                return 'bg-emerald-50 text-emerald-700 border-emerald-100';
            case 'failed':
                return 'bg-rose-50 text-rose-700 border-rose-100';
            case 'refunded':
                return 'bg-amber-50 text-amber-700 border-amber-100';
            default:
                return 'bg-slate-50 text-slate-700 border-slate-100';
        }
    };

    if (loading && history.length === 0) {
        return (
            <div className="p-8 flex justify-center items-center flex-col gap-4">
                <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                <p className="text-slate-500 font-medium animate-pulse">
                    {t('common:loading')}
                </p>
            </div>
        );
    }

    return (
        <div className="workspace-page p-6 space-y-6">
            <div className="flex flex-col gap-1">
                <h1 className="workspace-page-title text-2xl font-semibold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
                    <CreditCard className="text-primary" size={28} />
                    {t('billingHistory.title')}
                </h1>
                <p className="text-slate-500 text-sm font-medium italic ">
                    {t('billingHistory.description')}
                </p>
            </div>

            <div className="workspace-panel bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-none shadow-none dark:shadow-none">
                <WorkspaceTableScroll className="overflow-x-auto">
                    <table
                        className={
                            'workspace-table ' +
                            (clsx(
                                'w-full border-collapse',
                                isRTL ? 'text-right' : 'text-left',
                            ) || '')
                        }
                        dir={isRTL ? 'rtl' : 'ltr'}
                    >
                        <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
                                <th className="px-6 py-4 text-[11px] font-semibold text-slate-500  ">
                                    <div className="flex items-center gap-2">
                                        <Calendar size={12} />
                                        {t('billingHistory.date')}
                                    </div>
                                </th>
                                <th className="px-6 py-4 text-[11px] font-semibold text-slate-500  ">
                                    <div className="flex items-center gap-2">
                                        <CreditCard size={12} />
                                        {t('billingHistory.plan')}
                                    </div>
                                </th>
                                <th className="px-6 py-4 text-[11px] font-semibold text-slate-500  ">
                                    <div className="flex items-center gap-2">
                                        <RefreshCcw size={12} />
                                        {t('billingHistory.cycle')}
                                    </div>
                                </th>
                                <th className="px-6 py-4 text-[11px] font-semibold text-slate-500  ">
                                    <div className="flex items-center gap-2">
                                        <Clock size={12} />
                                        {t('billingHistory.period')}
                                    </div>
                                </th>
                                <th className="px-6 py-4 text-[11px] font-semibold text-slate-500  ">
                                    <div className="flex items-center gap-2">
                                        <DollarSign size={12} />
                                        {t('billingHistory.amount')}
                                    </div>
                                </th>
                                <th className="px-6 py-4 text-[11px] font-semibold text-slate-500  ">
                                    <div className="flex items-center gap-2">
                                        <Clock size={12} />
                                        {t('billingHistory.status')}
                                    </div>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                            {history.length > 0 ? (
                                history.map((item) => (
                                    <tr
                                        key={item.id}
                                        className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors group"
                                    >
                                        <td className="px-6 py-4">
                                            <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                {new Intl.DateTimeFormat(
                                                    isRTL ? 'ar-EG' : 'en-US',
                                                    {
                                                        month: 'short',
                                                        day: '2-digit',
                                                        year: 'numeric',
                                                    },
                                                ).format(
                                                    new Date(item.createdAt),
                                                )}
                                            </div>
                                            <div className="text-[11px] text-slate-500 font-medium">
                                                {new Intl.DateTimeFormat(
                                                    isRTL ? 'ar-EG' : 'en-US',
                                                    {
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                        hour12: true,
                                                    },
                                                ).format(
                                                    new Date(item.createdAt),
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold   bg-primary/10 text-primary border border-primary/20">
                                                {t(
                                                    `plans.${item.plan.toLowerCase()}.name`,
                                                    { defaultValue: item.plan },
                                                )}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            {item.billingCycle ? (
                                                <span className="text-xs font-semibold text-slate-600 dark:text-slate-500 capitalize">
                                                    {t(
                                                        `subscriptions:${item.billingCycle.toLowerCase()}`,
                                                    )}
                                                </span>
                                            ) : (
                                                <span className="text-xs text-slate-500">
                                                    ---
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            {item.periodStart &&
                                            item.periodEnd ? (
                                                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-500 flex flex-col">
                                                    <span>
                                                        {new Intl.DateTimeFormat(
                                                            isRTL
                                                                ? 'ar-EG'
                                                                : 'en-US',
                                                            {
                                                                month: 'short',
                                                                day: '2-digit',
                                                            },
                                                        ).format(
                                                            new Date(
                                                                item.periodStart,
                                                            ),
                                                        )}
                                                    </span>
                                                    <span className="">-</span>
                                                    <span>
                                                        {new Intl.DateTimeFormat(
                                                            isRTL
                                                                ? 'ar-EG'
                                                                : 'en-US',
                                                            {
                                                                month: 'short',
                                                                day: '2-digit',
                                                                year: 'numeric',
                                                            },
                                                        ).format(
                                                            new Date(
                                                                item.periodEnd,
                                                            ),
                                                        )}
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-slate-500">
                                                    ---
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-sm font-semibold text-slate-900 dark:text-white">
                                                {Number(item.amount).toFixed(2)}{' '}
                                                {t(
                                                    'subscriptions:currencySymbol',
                                                )}
                                            </div>
                                            {item.paddleTransactionId && (
                                                <div className="text-[11px] text-slate-500 font-medium group-hover:text-primary transition-colors truncate max-w-[120px]">
                                                    ID:{' '}
                                                    {item.paddleTransactionId}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div
                                                className={clsx(
                                                    'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold   border transition-all duration-300',
                                                    getStatusClass(item.status),
                                                )}
                                            >
                                                {getStatusIcon(item.status)}
                                                {t(
                                                    `billingHistory.status_${item.status.toLowerCase()}` as any,
                                                ) || item.status}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="px-6 py-12 text-center"
                                    >
                                        <div className="flex flex-col items-center gap-3 ">
                                            <CreditCard
                                                size={48}
                                                className="text-slate-500"
                                            />
                                            <p className="text-slate-500 font-semibold">
                                                {t('billingHistory.noHistory')}
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </WorkspaceTableScroll>

                {/* Pagination Controls */}
                {meta && meta.totalPages > 1 && (
                    <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                        <div className="text-xs font-medium text-slate-500">
                            {t('common:pagination.showing', {
                                from: (meta.page - 1) * meta.limit + 1,
                                to: Math.min(
                                    meta.page * meta.limit,
                                    meta.total,
                                ),
                                total: meta.total,
                                defaultValue: `${(meta.page - 1) * meta.limit + 1}-${Math.min(meta.page * meta.limit, meta.total)} of ${meta.total}`,
                            })}
                        </div>
                        <div className="flex items-center gap-2">
                            <WorkspaceIconButton
                                onClick={handlePrevPage}
                                disabled={!meta.hasPreviousPage || loading}
                                className={
                                    'workspace-button ' +
                                    (clsx(
                                        'inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-all duration-200',
                                        meta.hasPreviousPage && !loading
                                            ? 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-500 hover:bg-primary hover:text-white hover:border-primary cursor-pointer'
                                            : 'border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-600 cursor-not-allowed',
                                    ) || '')
                                }
                                action="back"
                            >
                                {isRTL ? (
                                    <ChevronRight size={16} />
                                ) : (
                                    <ChevronLeft size={16} />
                                )}
                            </WorkspaceIconButton>

                            <div className="flex items-center gap-1">
                                {Array.from(
                                    { length: meta.totalPages },
                                    (_, i) => i + 1,
                                )
                                    .filter((p) => {
                                        if (meta.totalPages <= 5) return true;
                                        if (p === 1 || p === meta.totalPages)
                                            return true;
                                        if (Math.abs(p - page) <= 1)
                                            return true;
                                        return false;
                                    })
                                    .reduce<(number | string)[]>(
                                        (acc, p, idx, arr) => {
                                            if (
                                                idx > 0 &&
                                                p - (arr[idx - 1] as number) > 1
                                            ) {
                                                acc.push('...');
                                            }
                                            acc.push(p);
                                            return acc;
                                        },
                                        [],
                                    )
                                    .map((p, idx) =>
                                        typeof p === 'string' ? (
                                            <span
                                                key={`ellipsis-${idx}`}
                                                className="px-1 text-slate-500 text-xs"
                                            >
                                                ...
                                            </span>
                                        ) : (
                                            <button
                                                key={p}
                                                onClick={() => setPage(p)}
                                                disabled={loading}
                                                className={
                                                    'workspace-button ' +
                                                    (clsx(
                                                        'w-8 h-8 rounded-lg text-xs font-semibold transition-all duration-200',
                                                        p === page
                                                            ? 'bg-primary text-white shadow-none shadow-none'
                                                            : 'text-slate-500 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800',
                                                    ) || '')
                                                }
                                            >
                                                {p}
                                            </button>
                                        ),
                                    )}
                            </div>

                            <WorkspaceIconButton
                                onClick={handleNextPage}
                                disabled={!meta.hasNextPage || loading}
                                className={
                                    'workspace-button ' +
                                    (clsx(
                                        'inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-all duration-200',
                                        meta.hasNextPage && !loading
                                            ? 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-500 hover:bg-primary hover:text-white hover:border-primary cursor-pointer'
                                            : 'border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-600 cursor-not-allowed',
                                    ) || '')
                                }
                                action="back"
                            >
                                {isRTL ? (
                                    <ChevronLeft size={16} />
                                ) : (
                                    <ChevronRight size={16} />
                                )}
                            </WorkspaceIconButton>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default BillingHistory;
