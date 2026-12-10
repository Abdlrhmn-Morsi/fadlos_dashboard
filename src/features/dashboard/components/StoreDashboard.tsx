import { detailPath } from '../../../utils/detail-links';
import {
    storeStatusTone,
    verificationPresentation,
} from '../../stores/store-status';
import {
    ArrowUpRight,
    Check,
    ChevronRight,
    Clock3,
    ShieldAlert,
    ShieldX,
    CirclePause,
    FileQuestion,
    Crown,
    Heart,
    Layers,
    Package,
    Plus,
    Settings2,
    ShoppingBag,
    Star,
    Store,
    Truck,
    Users,
    Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useAuth } from '../../../contexts/AuthContext';
import { UserRole } from '../../../types/user-role';
import type { DashboardStats } from '../models/dashboard.model';
import type { SubscriptionUsage } from '../../subscriptions/api/subscriptions.api';
import CountdownTimer from '../../../components/common/CountdownTimer';
import { DashboardHeading, Metric, PanelHeading } from './DashboardUI';
import HospitalityBanner from './HospitalityBanner';
import RevenueChart from './RevenueChart';

interface StoreDashboardProps {
    stats: DashboardStats;
    user: NonNullable<ReturnType<typeof useAuth>['user']>;
    storeDetails: {
        status?: string;
        statusReason?: string;
        logo?: string;
        isVerified?: boolean;
        verification?: { status?: string; rejectionReason?: string };
    } | null;
    subscription: SubscriptionUsage | null;
    hasPermission: (permission: string) => boolean;
}

export default function StoreDashboard({
    stats,
    user,
    storeDetails,
    subscription,
    hasPermission,
}: StoreDashboardProps) {
    const { t, i18n } = useTranslation([
        'dashboard',
        'common',
        'subscriptions',
        'stores',
    ]);
    const { isRTL } = useLanguage();
    const canViewAnalytics = hasPermission('analytics.view');
    const canViewOrders = hasPermission('orders.view');
    const isOwner = user.role === UserRole.STORE_OWNER;
    const number = (value = 0) => value.toLocaleString(i18n.language, { numberingSystem: 'latn' });
    const money = (value = 0) => (
        <>
            {number(value)} <small>{t('common:currencySymbol')}</small>
        </>
    );
    const steps = [
        {
            title: t('workspace.uploadLogo'),
            description: t('workspace.logoIntro'),
            complete: !!storeDetails?.logo,
            to: '/store-settings',
            icon: Store,
        },
        {
            title: t('workspace.createCategory'),
            description: t('workspace.categoryIntro'),
            complete: (stats.totalCategories || 0) > 0,
            to: '/categories',
            icon: Layers,
        },
        {
            title: t('workspace.addProduct'),
            description: t('workspace.productIntro'),
            complete: stats.totalProducts > 0,
            to: '/products/new',
            icon: Package,
        },
    ];
    const completed = steps.filter((step) => step.complete).length;
    const nextStep = steps.find((step) => !step.complete);
    const status = storeDetails?.status?.toUpperCase();
    const tone = storeStatusTone(status);
    const StatusIcon =
        status === 'SUSPENDED'
            ? ShieldAlert
            : status === 'INACTIVE'
              ? CirclePause
              : Clock3;
    const verification = verificationPresentation(
        storeDetails?.verification?.status,
        storeDetails?.isVerified,
    );
    const VerificationIcon =
        verification.status === 'REJECTED'
            ? ShieldX
            : verification.status === 'PENDING'
              ? Clock3
              : FileQuestion;
    const branch = user.profile?.employee?.branch;
    const statuses = [
        { label: t('status.pending'), keys: ['PENDING'], color: 'amber' },
        {
            label: t('workspace.inProgress'),
            keys: ['CONFIRMED', 'PREPARING', 'READY', 'DRIVER_ASSIGNED'],
            color: 'blue',
        },
        {
            label: t('status.out_for_delivery'),
            keys: ['OUT_FOR_DELIVERY'],
            color: 'blue',
        },
        {
            label: t('status.delivered'),
            keys: ['DELIVERED', 'DELIVERED_CONFIRMED'],
            color: 'green',
        },
        { label: t('status.cancelled'), keys: ['CANCELLED'], color: 'rose' },
        { label: t('status.returned'), keys: ['RETURNED'], color: 'rose' },
    ].map((item) => ({
        ...item,
        // The API uses lowercase enum values. The uppercase settled alias is
        // a subset of delivered orders, not an additional delivery status.
        value: item.keys.includes('DELIVERED')
            ? Math.max(...item.keys.map((key) => Number(
                  stats.statusCounts?.[key.toLowerCase()] ?? stats.statusCounts?.[key] ?? 0,
              )))
            : item.keys.reduce(
                  (sum, key) => sum + Number(
                      stats.statusCounts?.[key.toLowerCase()] ?? stats.statusCounts?.[key] ?? 0,
                  ),
                  0,
              ),
    }));
    const statusTotal = statuses.reduce((sum, item) => sum + item.value, 0);
    const secondaryMetrics = [
        {
            title: t('totalProducts'),
            value: stats.totalProducts,
            icon: Package,
            show: true,
        },
        {
            title: t('totalCategories'),
            value: stats.totalCategories,
            icon: Layers,
            show: true,
        },
        {
            title: t('totalAddons'),
            value: stats.totalAddons,
            icon: Plus,
            show: true,
        },
        {
            title: t('totalClients'),
            value: stats.totalClients,
            icon: Users,
            show: hasPermission('clients.view'),
        },
        {
            title: t('totalFollowers'),
            value: stats.totalFollowers,
            icon: Heart,
            show:
                hasPermission('followers.view') || hasPermission('store.view'),
        },
        {
            title: t('totalReviews'),
            value: stats.totalReviews,
            icon: Star,
            show: hasPermission('reviews.view'),
        },
        {
            title: t('totalEmployees'),
            value: stats.totalEmployees,
            icon: Users,
            show: hasPermission('employees.view'),
        },
        {
            title: t('totalDrivers'),
            value: stats.totalDrivers,
            icon: Truck,
            show: hasPermission('delivery_drivers.view'),
        },
    ].filter((metric) => metric.show && metric.value !== undefined);

    return (
        <div className="dashboard-workspace">
            <HospitalityBanner />
            <DashboardHeading
                action={
                    hasPermission('products.create') && (
                        <Link
                            className="dashboard-button dashboard-button-primary"
                            to="/products/new"
                        >
                            <Plus size={17} />
                            {t('workspace.addProduct')}
                        </Link>
                    )
                }
            />
            {status && status !== 'ACTIVE' && hasPermission('store.view') && (
                <div
                    className="dashboard-notice dashboard-store-status"
                    data-tone={tone}
                    role="status"
                >
                    <StatusIcon size={20} aria-hidden="true" />
                    <div>
                        <strong>
                            {t(
                                status === 'SUSPENDED'
                                      ? 'workspace.storeSuspended'
                                      : status === 'INACTIVE'
                                        ? 'workspace.storeInactive'
                                        : 'workspace.storeUnderReview',
                            )}
                        </strong>
                        <p>
                            {storeDetails?.statusReason ||
                                t('workspace.completeStoreInfo')}
                        </p>
                    </div>
                    <Link to="/store-settings" className="dashboard-text-link">
                        {t('viewDetails')}
                        <ChevronRight size={15} className="rtl:rotate-180" />
                    </Link>
                </div>
            )}
            {storeDetails && verification.status !== 'APPROVED' && hasPermission('store.view') && (
                <div
                    className="dashboard-notice dashboard-store-status"
                    data-tone={verification.tone}
                    role="status"
                >
                    <VerificationIcon size={20} aria-hidden="true" />
                    <div>
                        <strong>
                            {t('stores:storeVerification')} ·{' '}
                            {t(
                                `stores:verificationStatus.${verification.status}`,
                            )}
                        </strong>
                        <p>
                            {verification.status === 'REJECTED'
                                ? storeDetails.verification?.rejectionReason ||
                                  t('stores:verificationNeedsUpdate')
                                : t(
                                      `stores:verificationNotice.${verification.status}`,
                                  )}
                        </p>
                    </div>
                    {isOwner && (
                        <Link
                            to="/store-settings?tab=verification"
                            className="dashboard-text-link"
                        >
                            {t('viewDetails')}
                            <ChevronRight
                                size={15}
                                className="rtl:rotate-180"
                            />
                        </Link>
                    )}
                </div>
            )}
            {subscription?.isGracePeriod && isOwner && (
                <div className="dashboard-notice" role="status">
                    <Clock3 size={20} />
                    <div>
                        <strong>{t('subscriptions:planEndingAlert')}</strong>
                        {subscription.gracePeriodEnd && (
                            <CountdownTimer
                                expiryDate={subscription.gracePeriodEnd}
                            />
                        )}
                    </div>
                    <Link to="/subscription" className="dashboard-button">
                        {t('subscriptions:renewBundle')}
                    </Link>
                </div>
            )}
            {branch && (
                <div className="dashboard-notice">
                    <Store size={20} />
                    <div>
                        <strong>{t('common:branch')}</strong>
                        <p>
                            {(isRTL
                                ? [
                                      branch.town?.arName ||
                                          branch.town?.enName,
                                      branch.place?.arName ||
                                          branch.place?.enName,
                                      branch.addressAr || branch.addressEn,
                                  ]
                                : [
                                      branch.town?.enName ||
                                          branch.town?.arName,
                                      branch.place?.enName ||
                                          branch.place?.arName,
                                      branch.addressEn || branch.addressAr,
                                  ]
                            )
                                .filter(Boolean)
                                .join(' · ')}
                        </p>
                    </div>
                </div>
            )}

            {isOwner && storeDetails && completed < steps.length && (
                <section className="dashboard-panel dashboard-setup">
                    <div className="dashboard-setup-intro">
                        <span className="dashboard-eyebrow">
                            {t('workspace.setupGuide')}
                        </span>
                        <h2>{t('workspace.storeReady')}</h2>
                        <p>{t('workspace.setupIntro')}</p>
                        <div className="dashboard-progress-label">
                            <span>
                                {t('workspace.setupProgress', {
                                    completed,
                                    total: steps.length,
                                })}
                            </span>
                            <span>
                                {Math.round((completed / steps.length) * 100)}%
                            </span>
                        </div>
                        <progress
                            max={steps.length}
                            value={completed}
                            aria-label={t('workspace.setupGuide')}
                        />
                        {nextStep && (
                            <Link
                                to={nextStep.to}
                                className="dashboard-text-link"
                            >
                                {t('workspace.continueSetup')}
                                <ArrowUpRight
                                    size={16}
                                    className="rtl:-scale-x-100"
                                />
                            </Link>
                        )}
                    </div>
                    <div className="dashboard-setup-steps">
                        {steps.map((step, index) => (
                            <Link
                                key={step.to}
                                to={step.to}
                                className={`dashboard-setup-step ${step.complete ? 'is-complete' : ''}`}
                            >
                                <span className="dashboard-step-number">
                                    {step.complete ? (
                                        <Check size={16} />
                                    ) : (
                                        index + 1
                                    )}
                                </span>
                                <span>
                                    <strong>{step.title}</strong>
                                    <small>{step.description}</small>
                                </span>
                                <step.icon size={18} />
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            {(canViewAnalytics || canViewOrders) && (
                <div className="dashboard-metrics">
                    {canViewAnalytics && (
                        <Metric
                            title={t('totalRevenue')}
                            value={money(stats.totalRevenue)}
                            icon={Wallet}
                            detail={
                                <>
                                    <span>
                                        {t('todayRevenue')}:{' '}
                                        {number(stats.todayRevenue)}{' '}
                                        {t('common:currencySymbol')}
                                    </span>
                                    <span>
                                        {t('pendingRevenue')}:{' '}
                                        {number(stats.totalPendingRevenue)}{' '}
                                        {t('common:currencySymbol')}
                                    </span>
                                </>
                            }
                        />
                    )}
                    {canViewOrders && (
                        <Metric
                            title={t('totalOrders')}
                            value={number(stats.totalOrders)}
                            icon={ShoppingBag}
                            detail={
                                <>
                                    {t('todayOrders')}:{' '}
                                    {number(stats.todayOrders)}
                                </>
                            }
                        />
                    )}
                    {canViewAnalytics && (
                        <Metric
                            title={t('avgOrderValue')}
                            value={money(stats.avgOrderValue)}
                            icon={ArrowUpRight}
                            detail={t('workspace.perOrder')}
                        />
                    )}
                    {canViewOrders && (
                        <Metric
                            title={t('pendingOrders')}
                            value={number(stats.pendingOrders)}
                            icon={Clock3}
                            detail={
                                <Link
                                    to="/orders"
                                    className="dashboard-text-link"
                                >
                                    {t('needsAction')}
                                    <ChevronRight
                                        size={13}
                                        className="rtl:rotate-180"
                                    />
                                </Link>
                            }
                        />
                    )}
                </div>
            )}

            {(canViewAnalytics || canViewOrders) && (
                <div
                    className={`dashboard-business-grid ${!canViewAnalytics || !canViewOrders ? 'dashboard-business-grid-single' : ''}`}
                >
                    {canViewAnalytics && (
                        <RevenueChart data={stats.chartData || []} />
                    )}
                    {canViewOrders && (
                        <section className="dashboard-panel dashboard-orders">
                            <PanelHeading
                                title={t('orderSummary')}
                                description={t('workspace.allOrders')}
                                action={
                                    <Link
                                        to="/orders"
                                        className="dashboard-icon-link"
                                        aria-label={t('workspace.viewOrders')}
                                    >
                                        <ArrowUpRight
                                            size={19}
                                            className="rtl:-scale-x-100"
                                        />
                                    </Link>
                                }
                            />
                            <div className="dashboard-order-total">
                                {number(stats.totalOrders)}
                                <span>{t('totalOrders')}</span>
                            </div>
                            <div
                                className="dashboard-status-bar"
                                aria-hidden="true"
                            >
                                {statuses.map((item) => (
                                    <span
                                        key={item.label}
                                        className={`status-${item.color}`}
                                        style={{ flexGrow: item.value }}
                                    />
                                ))}
                            </div>
                            <div className="dashboard-order-statuses">
                                {statuses.map((item) => (
                                    <div key={item.label}>
                                        <span
                                            title={item.keys
                                                .map((key) =>
                                                    t(
                                                        `status.${key.toLowerCase()}`,
                                                    ),
                                                )
                                                .join(', ')}
                                        >
                                            <i
                                                className={`status-${item.color}`}
                                            />
                                            {item.label}
                                        </span>
                                        <strong>{number(item.value)}</strong>
                                    </div>
                                ))}
                            </div>
                            {statusTotal === 0 && (
                                <p className="dashboard-footnote">
                                    {t('workspace.noOrdersIntro')}
                                </p>
                            )}
                        </section>
                    )}
                </div>
            )}

            <section className="dashboard-catalog">
                <div className="dashboard-section-title">
                    <h2>{t('workspace.storeAtGlance')}</h2>
                    <span>{t('workspace.allTime')}</span>
                </div>
                <div className="dashboard-catalog-metrics">
                    {secondaryMetrics.map((metric) => (
                        <div key={metric.title}>
                            <metric.icon size={17} strokeWidth={1.6} />
                            <span>{metric.title}</span>
                            <strong>{number(metric.value)}</strong>
                        </div>
                    ))}
                </div>
            </section>

            <div className="dashboard-bottom-grid">
                <section className="dashboard-panel">
                    <PanelHeading
                        title={t('topProducts')}
                        description={t('workspace.productsIntro')}
                        action={
                            hasPermission('products.view') && (
                                <Link
                                    className="dashboard-text-link"
                                    to="/products"
                                >
                                    {t('common:viewAll')}
                                    <ChevronRight
                                        size={14}
                                        className="rtl:rotate-180"
                                    />
                                </Link>
                            )
                        }
                    />
                    {stats.topRatedProducts?.length ? (
                        <div className="dashboard-ranked-list">
                            {stats.topRatedProducts
                                .slice(0, 4)
                                .map((product, index) => (
                                    <div
                                        className="dashboard-ranked-item"
                                        key={product.id}
                                    >
                                        <span className="dashboard-rank">
                                            {String(index + 1).padStart(2, '0')}
                                        </span>
                                        <div className="dashboard-product-image">
                                            {product.coverImage ? (
                                                <img
                                                    src={product.coverImage}
                                                    alt=""
                                                />
                                            ) : (
                                                <Package size={19} />
                                            )}
                                        </div>
                                        <div className="dashboard-ranked-name">
                                            <strong>
                                                {isRTL
                                                    ? product.nameAr ||
                                                      product.name
                                                    : product.name}
                                            </strong>
                                            <small>
                                                {number(product.unitsSold)}{' '}
                                                {t('common:unitsSold')}
                                            </small>
                                        </div>
                                        {hasPermission('products.view') && (
                                            <Link
                                                to={detailPath('products', product)}
                                                aria-label={t(
                                                    'workspace.viewProduct',
                                                    {
                                                        name: isRTL
                                                            ? product.nameAr ||
                                                              product.name
                                                            : product.name,
                                                    },
                                                )}
                                                className="dashboard-icon-link"
                                            >
                                                <ArrowUpRight
                                                    size={17}
                                                    className="rtl:-scale-x-100"
                                                />
                                            </Link>
                                        )}
                                    </div>
                                ))}
                        </div>
                    ) : (
                        <div className="dashboard-empty">
                            <Package size={28} strokeWidth={1.4} />
                            <h3>{t('workspace.noProducts')}</h3>
                            <p>{t('workspace.noProductsIntro')}</p>
                            {hasPermission('products.create') && (
                                <Link
                                    to="/products/new"
                                    className="dashboard-text-link"
                                >
                                    {t('workspace.addProduct')}
                                    <Plus size={15} />
                                </Link>
                            )}
                        </div>
                    )}
                </section>
                {isOwner && subscription ? (
                    <section className="dashboard-panel dashboard-plan">
                        <PanelHeading
                            title={t('subscriptions:currentPlan')}
                            action={<Crown size={20} />}
                        />
                        <div className="dashboard-plan-name">
                            {t(`plans.${subscription.plan?.toUpperCase()}`, {
                                defaultValue: subscription.plan,
                            })}
                            <span
                                className={`dashboard-plan-status ${subscription.status?.toUpperCase() === 'ACTIVE' ? 'is-active' : ''}`}
                            >
                                {t(
                                    `subscriptionStatus.${subscription.status?.toUpperCase()}`,
                                    { defaultValue: subscription.status },
                                )}
                            </span>
                        </div>
                        <p className="dashboard-description">
                            {subscription.currentPeriodEnd
                                ? t('workspace.planRenews', {
                                      date: new Date(
                                          subscription.currentPeriodEnd,
                                      ).toLocaleDateString(i18n.language, {
                                          numberingSystem: 'latn',
                                          month: 'short',
                                          day: 'numeric',
                                          year: 'numeric',
                                      }),
                                  })
                                : t('workspace.planIntro')}
                        </p>
                        <Link to="/subscription" className="dashboard-button">
                            {t('workspace.managePlan')}
                            <ArrowUpRight
                                size={16}
                                className="rtl:-scale-x-100"
                            />
                        </Link>
                        {hasPermission('store.view') && (
                            <Link
                                to="/store-settings"
                                className="dashboard-plan-settings"
                            >
                                <Settings2 size={17} />
                                <span>{t('common:storeSettings')}</span>
                                <ChevronRight
                                    size={16}
                                    className="rtl:rotate-180"
                                />
                            </Link>
                        )}
                    </section>
                ) : (
                    hasPermission('store.view') && (
                        <section className="dashboard-panel dashboard-plan">
                            <PanelHeading
                                title={t('common:manageYourStore')}
                                description={t('common:updateStoreDirectly')}
                            />
                            <Link
                                to="/store-settings"
                                className="dashboard-button"
                            >
                                <Settings2 size={16} />
                                {t('common:storeSettings')}
                            </Link>
                        </section>
                    )
                )}
            </div>
            {hasPermission('clients.view') && !!stats.topClients?.length && (
                <section className="dashboard-panel">
                    <PanelHeading
                        title={t('topClients')}
                        action={
                            <Link to="/clients" className="dashboard-text-link">
                                {t('common:viewAll')}
                            </Link>
                        }
                    />
                    <div className="dashboard-ranked-list">
                        {stats.topClients.slice(0, 3).map((client) => (
                            <Link
                                key={client.id}
                                to={`/clients/${client.customerId}`}
                                className="dashboard-ranked-item"
                            >
                                <Users size={18} />
                                <span className="dashboard-ranked-name">
                                    <strong>
                                        {client.client?.name ||
                                            client.client?.username ||
                                            '—'}
                                    </strong>
                                </span>
                                <span>
                                    {number(client.stats?.totalSpent)}{' '}
                                    {t('common:currencySymbol')}
                                </span>
                                <ArrowUpRight size={16} />
                            </Link>
                        ))}
                    </div>
                </section>
            )}
            {!canViewAnalytics && !canViewOrders && (
                <div className="dashboard-bottom-grid">
                    {[
                        {
                            title: t('topCategories'),
                            items: stats.topCategories,
                            to: '/categories',
                            empty: t('noCategoriesFound'),
                            canView: hasPermission('categories.view'),
                        },
                        {
                            title: t('topAddons'),
                            items: stats.topAddons,
                            to: '/addons',
                            empty: t('noAddonsFound'),
                            canView: hasPermission('addons.view'),
                        },
                    ].map((group) => (
                        <section className="dashboard-panel" key={group.to}>
                            <PanelHeading
                                title={group.title}
                                action={
                                    group.canView && (
                                        <Link
                                            className="dashboard-text-link"
                                            to={group.to}
                                        >
                                            {t('common:viewAll')}
                                        </Link>
                                    )
                                }
                            />
                            {group.items?.length ? (
                                <div className="dashboard-ranked-list">
                                    {group.items.slice(0, 3).map((item) => (
                                        <div
                                            key={item.id}
                                            className="dashboard-ranked-item"
                                        >
                                            <Layers size={18} />
                                            <strong>
                                                {isRTL
                                                    ? item.nameAr || item.name
                                                    : item.name}
                                            </strong>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="dashboard-empty">
                                    <Layers size={24} />
                                    <p>{group.empty}</p>
                                </div>
                            )}
                        </section>
                    ))}
                </div>
            )}
        </div>
    );
}
