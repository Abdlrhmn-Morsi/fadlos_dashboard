import { formatClock } from '../../../utils/time-format';
import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import React, { useEffect, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
    ReceiptText,
    CheckCircle2,
    XCircle,
    RefreshCcw,
    Clock,
    ChevronLeft,
    ChevronRight,
    AlertCircle,
} from 'lucide-react';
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
    paytabsTransactionId?: string;
    paymentEnvironment?: 'test' | null;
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
    const { t } = useTranslation(['subscriptions', 'common', 'dashboard']);
    const { isRTL } = useLanguage();
    const [history, setHistory] = useState<BillingItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [meta, setMeta] = useState<PaginationMeta | null>(null);
    const [failed, setFailed] = useState(false);
    const fetchHistory = useCallback(async (pageNum: number) => {
        setLoading(true);
        setFailed(false);
        try {
            const response = await getBillingHistory(pageNum, ITEMS_PER_PAGE);
            setHistory(response.data || []);
            setMeta(response.meta || null);
        } catch (error) {
            console.error('Failed to fetch billing history:', error);
            setFailed(true);
        } finally {
            setLoading(false);
        }
    }, []);
    useEffect(() => {
        fetchHistory(page);
    }, [page, fetchHistory]);
    const locale = isRTL ? 'ar-EG' : 'en-US';
    const date = (value?: string) =>
        value && Number.isFinite(new Date(value).getTime())
            ? new Intl.DateTimeFormat(locale, {
                  numberingSystem: 'latn',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
              }).format(new Date(value))
            : '—';
    const number = (value: number) =>
        Number(value || 0).toLocaleString(locale, {
            numberingSystem: 'latn',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    if (loading && !history.length)
        return <LoadingSkeleton variant="section" />;
    return (
        <div className="workspace-page operations-page billing-page">
            <header className="operations-heading">
                <div>
                    <p className="operations-eyebrow">
                        {t('usage.subscriptionEyebrow')}
                    </p>
                    <h1 className="workspace-page-title">
                        {t('billingHistory.title')}
                    </h1>
                    <p>{t('billingHistory.description')}</p>
                </div>
                <Link
                    to="/subscription"
                    className="workspace-button workspace-button-secondary"
                >
                    {t('billingHistory.managePlan')}
                </Link>
            </header>
            {failed ? (
                <div className="operations-error" role="alert">
                    <AlertCircle size={18} aria-hidden="true" />
                    <p>{t('billingHistory.loadFailed')}</p>
                    <button type="button" onClick={() => fetchHistory(page)}>
                        {t('usage.retry')}
                    </button>
                </div>
            ) : (
                <section
                    className="workspace-panel billing-ledger"
                    aria-busy={loading}
                >
                    <div className="operations-section-heading">
                        <div>
                            <h2>{t('billingHistory.transactions')}</h2>
                            <p>{t('billingHistory.ledgerHelp')}</p>
                        </div>
                        {meta && (
                            <span className="operations-badge">
                                {meta.total} {t('common:results')}
                            </span>
                        )}
                    </div>
                    <div className="billing-records">
                        {history.map((item) => {
                            const status = item.status.toLowerCase();
                            const codeFunded =
                                item.paddleTransactionId?.startsWith('code:');
                            const reference =
                                item.paytabsTransactionId ||
                                item.paddleTransactionId;
                            const Icon =
                                status === 'completed' || status === 'paid'
                                    ? CheckCircle2
                                    : status === 'failed'
                                      ? XCircle
                                      : status === 'refunded'
                                        ? RefreshCcw
                                        : Clock;
                            return (
                                <article
                                    key={item.id}
                                    className="billing-record"
                                >
                                    <div className="billing-record-top">
                                        <div className="billing-plan">
                                            <ReceiptText
                                                size={19}
                                                aria-hidden="true"
                                            />
                                            <div>
                                                <h3>
                                                    {t(
                                                        `plans.${item.plan.toLowerCase()}.name`,
                                                        {
                                                            defaultValue:
                                                                item.plan,
                                                        },
                                                    )}
                                                </h3>
                                                <p>
                                                    {item.billingCycle
                                                        ? t(
                                                              `dashboard:${item.billingCycle.toLowerCase()}`,
                                                              {
                                                                  defaultValue:
                                                                      item.billingCycle.replace(
                                                                          /_/g,
                                                                          ' ',
                                                                      ),
                                                              },
                                                          )
                                                        : '—'}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="billing-amount">
                                            {codeFunded ? (
                                                <strong>
                                                    {t(
                                                        'billingHistory.amountFree',
                                                    )}
                                                </strong>
                                            ) : (
                                                <>
                                                    <strong>
                                                        {number(item.amount)}
                                                    </strong>
                                                    <span>
                                                        {item.currency ||
                                                            t('currencySymbol')}
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                    {item.paymentEnvironment === 'test' && (
                                        <p className="billing-funding">
                                            {t('testPayment')}
                                        </p>
                                    )}
                                    <dl>
                                        <div>
                                            <dt>{t('billingHistory.date')}</dt>
                                            <dd>
                                                {date(item.createdAt)}
                                                <small>
                                                    {formatClock(
                                                        item.createdAt,
                                                        locale,
                                                    )}
                                                </small>
                                            </dd>
                                        </div>
                                        <div>
                                            <dt>
                                                {t('billingHistory.period')}
                                            </dt>
                                            <dd>
                                                {item.periodStart &&
                                                item.periodEnd ? (
                                                    <>
                                                        <span>
                                                            {date(
                                                                item.periodStart,
                                                            )}
                                                        </span>
                                                        <span aria-hidden="true">
                                                            {' '}
                                                            –{' '}
                                                        </span>
                                                        <span>
                                                            {date(
                                                                item.periodEnd,
                                                            )}
                                                        </span>
                                                    </>
                                                ) : (
                                                    '—'
                                                )}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt>
                                                {t('billingHistory.status')}
                                            </dt>
                                            <dd>
                                                <span
                                                    className={`operations-badge ${status === 'completed' || status === 'paid' ? 'is-success' : status === 'failed' ? 'is-danger' : ''}`}
                                                >
                                                    <Icon
                                                        size={13}
                                                        aria-hidden="true"
                                                    />
                                                    {t(
                                                        `billingHistory.status_${status}`,
                                                        {
                                                            defaultValue:
                                                                status ===
                                                                'paid'
                                                                    ? t(
                                                                          'billingHistory.status_completed',
                                                                      )
                                                                    : item.status,
                                                        },
                                                    )}
                                                </span>
                                            </dd>
                                        </div>
                                    </dl>
                                    {codeFunded ? (
                                        <p className="billing-funding">
                                            {t('billingHistory.promoCode')}
                                        </p>
                                    ) : (
                                        reference && (
                                            <details className="billing-reference">
                                                <summary>
                                                    {t(
                                                        'billingHistory.reference',
                                                    )}
                                                </summary>
                                                <bdi dir="ltr">{reference}</bdi>
                                            </details>
                                        )
                                    )}
                                </article>
                            );
                        })}
                        {!history.length && (
                            <div className="operations-empty">
                                <ReceiptText size={26} aria-hidden="true" />
                                <h3>{t('billingHistory.noHistory')}</h3>
                            </div>
                        )}
                    </div>
                    {meta && meta.totalPages > 1 && (
                        <nav
                            className="billing-pagination"
                            aria-label={t('billingHistory.pagination')}
                        >
                            <button
                                type="button"
                                disabled={!meta.hasPreviousPage || loading}
                                className="workspace-button workspace-button-secondary"
                                onClick={() => setPage((p) => p - 1)}
                            >
                                {isRTL ? (
                                    <ChevronRight
                                        size={16}
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <ChevronLeft size={16} aria-hidden="true" />
                                )}
                                {t('billingHistory.previous')}
                            </button>
                            <span>
                                {t('billingHistory.pageOf', {
                                    page,
                                    total: meta.totalPages,
                                })}
                            </span>
                            <button
                                type="button"
                                disabled={!meta.hasNextPage || loading}
                                className="workspace-button workspace-button-secondary"
                                onClick={() => setPage((p) => p + 1)}
                            >
                                {t('billingHistory.next')}
                                {isRTL ? (
                                    <ChevronLeft size={16} aria-hidden="true" />
                                ) : (
                                    <ChevronRight
                                        size={16}
                                        aria-hidden="true"
                                    />
                                )}
                            </button>
                        </nav>
                    )}
                </section>
            )}
        </div>
    );
};
export default BillingHistory;
