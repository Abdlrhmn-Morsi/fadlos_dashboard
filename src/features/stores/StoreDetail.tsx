import { formatClockTime } from '../../utils/time-format';
import { detailPath } from '../../utils/detail-links';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import WorkspaceIconButton from '../../components/ui/WorkspaceIconButton';
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    Store,
    ChevronLeft,
    DollarSign,
    ShoppingBag,
    Package,
    Layers,
    Clock,
    CheckCircle,
    XCircle,
    ShieldAlert,
    ExternalLink,
} from 'lucide-react';
import { getStoreById } from './api/stores.api';
import AdminBillingTransactions from '../analytics/pages/AdminBillingTransactions';
import { useLanguage } from '../../contexts/LanguageContext';

const DetailPanel = ({
    title,
    children,
}: {
    title: string;
    children: React.ReactNode;
}) => (
    <section className="workspace-panel store-detail-panel">
        <h2 className="workspace-card-title">{title}</h2>
        {children}
    </section>
);

const DetailRow = ({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) => (
    <div className="store-detail-row">
        <dt>{label}</dt>
        <dd>{children}</dd>
    </div>
);

const StoreDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { t } = useTranslation(['stores', 'common', 'subscriptions']);
    const { isRTL } = useLanguage();
    const [store, setStore] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let current = true;
        const fetchStoreDetail = async () => {
            if (!id) return;
            setLoading(true);
            try {
                const data = await getStoreById(id);
                if (!current) return;
                setStore(data);
                const canonical = detailPath('stores', data);
                if (canonical !== `/stores/${encodeURIComponent(id)}`) navigate(canonical, { replace: true });
                setError(null);
            } catch (err: any) {
                if (!current) return;
                console.error('Failed to fetch store details:', err);
                setError(t('common:failedToLoad'));
            } finally {
                if (current) setLoading(false);
            }
        };

        fetchStoreDetail();
        return () => { current = false; };
    }, [id, t, navigate]);

    const getStatusBadge = (status: string) => {
        const baseClass =
            'inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold   rounded-lg';
        const s = status?.toUpperCase();
        switch (s) {
            case 'ACTIVE':
                return (
                    <span
                        className={`${baseClass} bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400`}
                    >
                        <CheckCircle size={12} /> {t('common:active')}
                    </span>
                );
            case 'INACTIVE':
                return (
                    <span
                        className={`${baseClass} bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-500`}
                    >
                        <XCircle size={12} /> {t('common:inactive')}
                    </span>
                );
            case 'PENDING':
                return (
                    <span
                        className={`${baseClass} bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400`}
                    >
                        <Clock size={12} /> {t('common:pending')}
                    </span>
                );
            case 'SUSPENDED':
                return (
                    <span
                        className={`${baseClass} bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400`}
                    >
                        <ShieldAlert size={12} /> {t('common:suspended')}
                    </span>
                );
            default:
                return (
                    <span
                        className={`${baseClass} bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-500`}
                    >
                        {status}
                    </span>
                );
        }
    };

    if (loading) return <LoadingSkeleton />;

    if (error || !store) {
        return (
            <div className="p-10 text-center">
                <div className="bg-rose-50 text-rose-600 p-6 border border-rose-100 font-semibold inline-block">
                    {error || t('common:noDataAvailable')}
                </div>
                <div className="mt-6">
                    <button
                        onClick={() => navigate('/stores')}
                        className="workspace-button flex items-center gap-2 mx-auto text-primary font-semibold   text-sm hover:underline"
                        aria-label={String(t('common:back'))}
                    >
                        <ChevronLeft size={18} /> {t('common:back')}
                    </button>
                </div>
            </div>
        );
    }

    const name = isRTL ? store.nameAr || store.name : store.name;
    const localized = (item: any) =>
        isRTL
            ? item.arName ||
              item.nameAr ||
              item.ar_name ||
              item.enName ||
              item.name ||
              item.en_name
            : item.enName || item.name || item.en_name;
    const date = (value: string) =>
        value
            ? new Date(value).toLocaleDateString(isRTL ? 'ar-EG' : 'en-US', {
                  numberingSystem: 'latn',
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
              })
            : t('never');
    const safeLink = (url: string) => {
        try {
            return ['http:', 'https:'].includes(new URL(url).protocol);
        } catch {
            return false;
        }
    };
    const yesNo = (value: boolean) => t(value ? 'common:yes' : 'common:no');
    const stats = [
        {
            title: t('revenue'),
            value: `${Number(store.totalRevenue || 0).toLocaleString(undefined, { numberingSystem: 'latn' })} ${t('common:currencySymbol')}`,
            icon: DollarSign,
        },
        {
            title: t('orders'),
            value: store.totalOrders || 0,
            icon: ShoppingBag,
        },
        {
            title: t('products'),
            value: store.products?.length || 0,
            icon: Package,
            path: '/products',
        },
        {
            title: t('categories'),
            value: store.categories?.length || 0,
            icon: Layers,
            path: '/categories',
        },
        {
            title: t('common:addons'),
            value: store.addons?.length || 0,
            icon: Package,
            path: '/addons',
        },
    ];
    const tags = (items: any[]) =>
        items?.length ? (
            <div className="store-detail-tags">
                {items.map((item) => (
                    <span key={item.id}>{localized(item)}</span>
                ))}
            </div>
        ) : (
            t('notSet')
        );

    return (
        <div
            className="workspace-page admin-store-detail"
            dir={isRTL ? 'rtl' : 'ltr'}
        >
            <section className="workspace-panel store-detail-identity">
                {store.banner && (
                    <img
                        src={store.banner}
                        alt=""
                        className="store-detail-cover"
                    />
                )}
                <div className="store-detail-heading">
                    <WorkspaceIconButton
                        type="button"
                        action="back"
                        onClick={() => navigate('/stores')}
                    >
                        <ChevronLeft size={18} className="rtl:rotate-180" />
                    </WorkspaceIconButton>
                    <div className="store-detail-logo">
                        {store.logo ? (
                            <img src={store.logo} alt="" />
                        ) : (
                            <Store size={28} />
                        )}
                    </div>
                    <div className="store-detail-name">
                        <h1 className="workspace-page-title">{name}</h1>
                        <div className="store-detail-badges">
                            {getStatusBadge(store.status)}
                            {store.businessType && (
                                <span className="workspace-status-badge">
                                    {localized(store.businessType)}
                                </span>
                            )}
                            {store.isVerified && (
                                <span className="workspace-status-badge">
                                    <CheckCircle size={14} />
                                    {t('common:verified')}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </section>
            {store.statusReason && (
                <section className="store-detail-status-reason">
                    <ShieldAlert size={20} aria-hidden="true" />
                    <div>
                        <h2>{t('common:statusReason')}</h2>
                        <p>{store.statusReason}</p>
                    </div>
                </section>
            )}
            <div className="store-detail-stats">
                {stats.map(({ title, value, icon: Icon, path }) => {
                    const content = (
                        <>
                            <span className="store-detail-stat-label">
                                <Icon size={18} aria-hidden="true" />
                                {title}
                            </span>
                            <strong>{value}</strong>
                        </>
                    );
                    return path ? (
                        <button
                            type="button"
                            key={title}
                            className="workspace-panel store-detail-stat"
                            onClick={() =>
                                navigate(`${path}?storeId=${store.id}`)
                            }
                        >
                            {content}
                        </button>
                    ) : (
                        <div
                            key={title}
                            className="workspace-panel store-detail-stat"
                        >
                            {content}
                        </div>
                    );
                })}
            </div>
            <div className="store-detail-columns">
                <div className="store-detail-column">
                    <DetailPanel title={t('description')}>
                        <p className="store-detail-description">
                            {(isRTL
                                ? store.descriptionAr || store.description
                                : store.description) ||
                                t('common:noDescription')}
                        </p>
                        <dl>
                            <DetailRow label={t('slug')}>
                                <bdi>/{store.slug}</bdi>
                            </DetailRow>
                            <DetailRow label={t('common:plan')}>
                                {t(
                                    `subscriptions:plans.${store.plan?.toLowerCase()}.name`,
                                    { defaultValue: store.plan || t('notSet') },
                                )}
                            </DetailRow>
                            <DetailRow label={t('businessCategories')}>
                                {tags(store.businessCategories)}
                            </DetailRow>
                        </dl>
                    </DetailPanel>
                    <DetailPanel title={t('operationalStatus')}>
                        <dl>
                            <DetailRow label={t('acceptingOrdersLabel')}>
                                {t(
                                    store.isAcceptingOrders
                                        ? 'common:active'
                                        : 'common:inactive',
                                )}
                            </DetailRow>
                            <DetailRow label={t('openingHours')}>
                                {store.is24Hours ? (
                                    t('open24Hours')
                                ) : (
                                    <bdi>
                                        {formatClockTime(store.openingTime || '00:00', isRTL ? 'ar-EG' : 'en-US')} –{' '}
                                        {formatClockTime(store.closingTime || '00:00', isRTL ? 'ar-EG' : 'en-US')}
                                    </bdi>
                                )}
                            </DetailRow>
                            <DetailRow label={t('workingDays')}>
                                <div className="store-detail-days">
                                    {Array.from({ length: 7 }, (_, idx) => {
                                        const day = new Intl.DateTimeFormat(
                                            isRTL ? 'ar-EG' : 'en-US',
                                            {
                                                numberingSystem: 'latn',
                                                weekday: 'short',
                                                timeZone: 'UTC',
                                            },
                                        ).format(
                                            new Date(
                                                Date.UTC(2026, 10, 1 + idx),
                                            ),
                                        );
                                        const active =
                                            store.workingDays?.includes(idx);
                                        return (
                                            <span
                                                key={idx}
                                                data-active={Boolean(active)}
                                                title={`${day}: ${yesNo(active)}`}
                                            >
                                                {day}
                                            </span>
                                        );
                                    })}
                                </div>
                            </DetailRow>
                            <DetailRow label={t('acceptOrdersIfOffDay')}>
                                {yesNo(store.acceptOrdersIfOffDay)}
                            </DetailRow>
                            <DetailRow label={t('acceptOrdersInClosedHours')}>
                                {yesNo(store.acceptOrdersInClosedHours)}
                            </DetailRow>
                            <DetailRow label={t('createdAt')}>
                                {date(store.createdAt)}
                            </DetailRow>
                            <DetailRow label={t('lastOrder')}>
                                {date(store.lastOrderAt)}
                            </DetailRow>
                        </dl>
                    </DetailPanel>
                    <DetailPanel title={t('common:settings')}>
                        <dl>
                            <DetailRow label={t('enableStoreReviews')}>
                                {t(
                                    store.enableStoreReviews
                                        ? 'common:active'
                                        : 'common:inactive',
                                )}
                            </DetailRow>
                            <DetailRow label={t('enableProductReviews')}>
                                {t(
                                    store.enableProductReviews
                                        ? 'common:active'
                                        : 'common:inactive',
                                )}
                            </DetailRow>
                        </dl>
                    </DetailPanel>
                </div>
                <div className="store-detail-column">
                    <DetailPanel title={t('legalOwner')}>
                        <dl>
                            <DetailRow label={t('common:name')}>
                                {store.owner?.name || t('notSet')}
                            </DetailRow>
                            <DetailRow label={t('common:email')}>
                                <bdi>
                                    {store.owner?.email ||
                                        store.email ||
                                        t('notSet')}
                                </bdi>
                            </DetailRow>
                            <DetailRow label={t('common:phone')}>
                                <bdi>{store.phone || t('notSet')}</bdi>
                            </DetailRow>
                        </dl>
                    </DetailPanel>
                    <DetailPanel title={t('socialMedia')}>
                        <dl>
                            <DetailRow label={t('whatsapp')}>
                                <bdi>{store.whatsapp || t('notSet')}</bdi>
                            </DetailRow>
                            {store.socialMedia?.map((social: any) => (
                                <DetailRow
                                    key={social.id || social.platform}
                                    label={social.platform}
                                >
                                    {safeLink(social.url) ? (
                                        <a
                                            href={social.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            {social.url}
                                            <ExternalLink
                                                size={14}
                                                aria-hidden="true"
                                            />
                                        </a>
                                    ) : (
                                        social.url
                                    )}
                                </DetailRow>
                            ))}
                        </dl>
                    </DetailPanel>
                    <DetailPanel title={t('serviceCoverage')}>
                        <dl>
                            <DetailRow label={t('common:towns')}>
                                {tags(store.towns)}
                            </DetailRow>
                            <DetailRow label={t('common:places')}>
                                {tags(store.places)}
                            </DetailRow>
                        </dl>
                    </DetailPanel>
                </div>
            </div>
            <section className="workspace-panel store-detail-billing">
                <h2 className="workspace-card-title">
                    {t('dashboard:billingTransactions')}
                </h2>
                <AdminBillingTransactions storeId={store.id} compact={true} />
            </section>
        </div>
    );
};

export default StoreDetail;
