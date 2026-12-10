import { detailPath } from '../../../utils/detail-links';
import {
    ArrowUpRight,
    CheckCheck,
    CreditCard,
    Flag,
    MapPin,
    Package,
    ShieldCheck,
    Store,
    Truck,
    Users,
    Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useAuth } from '../../../contexts/AuthContext';
import { AdminPermissions } from '../../../types/admin-permissions';
import { UserRole } from '../../../types/user-role';
import type { DashboardStats } from '../models/dashboard.model';
import { DashboardHeading, Metric, PanelHeading } from './DashboardUI';
import HospitalityBanner from './HospitalityBanner';

export default function AdminDashboard({ stats }: { stats: DashboardStats }) {
    const { t, i18n } = useTranslation(['dashboard', 'common']);
    const { isRTL } = useLanguage();
    const { user, hasAdminPermission } = useAuth();
    const canAnalyze = hasAdminPermission(AdminPermissions.ANALYTICS_VIEW);
    const canViewStores = hasAdminPermission(AdminPermissions.STORES_VIEW);
    const canViewBilling = user?.role === UserRole.SUPER_ADMIN || canAnalyze;
    const number = (value = 0) => value.toLocaleString(i18n.language, { numberingSystem: 'latn' });
    const tasks = [
        {
            label: t('pendingStores'),
            count: stats.pendingStores,
            to: '/stores',
            icon: Store,
            allowed: canViewStores,
        },
        {
            label: t('pendingStoreVerifications'),
            count: stats.pendingStoreVerifications,
            to: '/stores/verification',
            icon: ShieldCheck,
            allowed: hasAdminPermission(
                AdminPermissions.STORE_VERIFICATION_VIEW,
            ),
        },
        {
            label: t('underReviewDrivers'),
            count: stats.underReviewDrivers,
            to: '/drivers/verification',
            icon: Truck,
            allowed: hasAdminPermission(
                AdminPermissions.DRIVER_VERIFICATION_VIEW,
            ),
        },
        {
            label: t('reportedReviews'),
            count: stats.reportedReviews,
            to: '/reported-reviews',
            icon: Flag,
            allowed: hasAdminPermission(AdminPermissions.REPORTED_REVIEWS_VIEW),
        },
    ].filter((task) => task.allowed && (task.count || 0) > 0);
    const infrastructure = [
        {
            title: t('totalCustomers'),
            value: stats.totalCustomers,
            icon: Users,
        },
        {
            title: t('totalEmployees'),
            value: stats.totalEmployees,
            icon: Users,
        },
        { title: t('totalCities'), value: stats.totalCities, icon: MapPin },
        { title: t('totalTowns'), value: stats.totalTowns, icon: MapPin },
        {
            title: t('totalBusinessTypes'),
            value: stats.totalBusinessTypes,
            icon: Store,
        },
        {
            title: t('totalBusinessCategories'),
            value: stats.totalBusinessCategories,
            icon: Package,
        },
    ];
    return (
        <div className="dashboard-workspace">
            <HospitalityBanner admin />
            <DashboardHeading
                admin
                action={
                    canAnalyze && (
                        <Link
                            to="/admin-analytics"
                            className="dashboard-button dashboard-button-primary"
                        >
                            {t('workspace.viewReports')}
                            <ArrowUpRight
                                size={17}
                                className="rtl:-scale-x-100"
                            />
                        </Link>
                    )
                }
            />
            <section className="dashboard-panel dashboard-attention">
                <PanelHeading
                    title={t('needsAttention')}
                    description={t('workspace.attentionIntro')}
                    action={
                        <span className="dashboard-count">
                            {number(
                                tasks.reduce(
                                    (sum, task) => sum + (task.count || 0),
                                    0,
                                ),
                            )}
                        </span>
                    }
                />
                {tasks.length ? (
                    <div className="dashboard-attention-items">
                        {tasks.map((task) => (
                            <Link key={task.to} to={task.to}>
                                <task.icon size={19} strokeWidth={1.7} />
                                <span>{task.label}</span>
                                <strong>{number(task.count)}</strong>
                                <ArrowUpRight
                                    size={16}
                                    className="rtl:-scale-x-100"
                                />
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="dashboard-all-clear">
                        <CheckCheck size={20} />
                        <strong>{t('workspace.allCaughtUp')}</strong>
                        <span>{t('workspace.noActionNeeded')}</span>
                    </div>
                )}
            </section>
            {canAnalyze && (
                <>
                    <div className="dashboard-section-title">
                        <h2>{t('platformOverview')}</h2>
                        <span>{t('workspace.allTime')}</span>
                    </div>
                    <div className="dashboard-metrics">
                        <Metric
                            title={t('totalRevenue')}
                            value={
                                <>
                                    {number(stats.totalRevenue)}{' '}
                                    <small>{t('common:storeCurrency')}</small>
                                </>
                            }
                            icon={Wallet}
                            detail={t('workspace.platformRevenue')}
                        />
                        <Metric
                            title={t('totalOrders')}
                            value={number(stats.totalOrders)}
                            icon={Package}
                            detail={t('workspace.acrossPlatform')}
                        />
                        <Metric
                            title={t('totalStores')}
                            value={number(stats.totalStores)}
                            icon={Store}
                            detail={t('workspace.storesLast30Days', {
                                count: stats.newStoresCount || 0,
                            })}
                        />
                        <Metric
                            title={t('activeSubscriptions')}
                            value={number(stats.activeSubscriptions)}
                            icon={CreditCard}
                            detail={t('workspace.activePlans')}
                        />
                    </div>
                    <div className="dashboard-platform-totals">
                        <div>
                            <Users size={18} />
                            <span>{t('platformUsers')}</span>
                            <strong>{number(stats.totalUsers)}</strong>
                        </div>
                        <div>
                            <Truck size={18} />
                            <span>{t('platformDrivers')}</span>
                            <strong>{number(stats.totalDrivers)}</strong>
                        </div>
                        <div>
                            <Package size={18} />
                            <span>{t('totalProducts')}</span>
                            <strong>{number(stats.totalProducts)}</strong>
                        </div>
                    </div>
                </>
            )}
            <div className="dashboard-bottom-grid dashboard-admin-lists">
                {(hasAdminPermission(
                    AdminPermissions.STORE_VERIFICATION_VIEW,
                ) ||
                    hasAdminPermission(
                        AdminPermissions.DRIVER_VERIFICATION_VIEW,
                    )) && (
                    <section className="dashboard-panel">
                        <PanelHeading
                            title={t('pendingApprovals')}
                            description={t('workspace.approvalsIntro')}
                        />
                        <div className="dashboard-ranked-list">
                            {hasAdminPermission(
                                AdminPermissions.STORE_VERIFICATION_VIEW,
                            ) &&
                                (stats.pendingApprovals?.stores || [])
                                    .slice(0, 3)
                                    .map((store) => (
                                        <Link
                                            to={
                                                canViewStores
                                                    ? detailPath('stores', store)
                                                    : '/stores/verification'
                                            }
                                            key={store.id}
                                            className="dashboard-ranked-item"
                                        >
                                            <span className="dashboard-product-image">
                                                <Store size={18} />
                                            </span>
                                            <span className="dashboard-ranked-name">
                                                <strong>
                                                    {isRTL
                                                        ? store.nameAr ||
                                                          store.name
                                                        : store.name}
                                                </strong>
                                                <small>
                                                    {t(
                                                        'storesAwaitingApproval',
                                                    )}
                                                </small>
                                            </span>
                                            <span className="dashboard-status-badge">
                                                {t('review')}
                                            </span>
                                            <ArrowUpRight
                                                size={16}
                                                className="rtl:-scale-x-100"
                                            />
                                        </Link>
                                    ))}
                            {hasAdminPermission(
                                AdminPermissions.DRIVER_VERIFICATION_VIEW,
                            ) &&
                                (stats.pendingApprovals?.drivers || [])
                                    .slice(0, 3)
                                    .map((driver) => (
                                        <Link
                                            to={`/drivers/verification/${driver.id}`}
                                            key={driver.id}
                                            className="dashboard-ranked-item"
                                        >
                                            <span className="dashboard-product-image">
                                                <Truck size={18} />
                                            </span>
                                            <span className="dashboard-ranked-name">
                                                <strong>
                                                    {driver.name ||
                                                        driver.user?.name ||
                                                        driver.username ||
                                                        '—'}
                                                </strong>
                                                <small>
                                                    {t('driversAwaitingReview')}
                                                </small>
                                            </span>
                                            <span className="dashboard-status-badge">
                                                {t('review')}
                                            </span>
                                            <ArrowUpRight
                                                size={16}
                                                className="rtl:-scale-x-100"
                                            />
                                        </Link>
                                    ))}
                            {!(
                                hasAdminPermission(
                                    AdminPermissions.STORE_VERIFICATION_VIEW,
                                ) && stats.pendingApprovals?.stores?.length
                            ) &&
                                !(
                                    hasAdminPermission(
                                        AdminPermissions.DRIVER_VERIFICATION_VIEW,
                                    ) && stats.pendingApprovals?.drivers?.length
                                ) && (
                                    <div className="dashboard-empty">
                                        <ShieldCheck
                                            size={28}
                                            strokeWidth={1.4}
                                        />
                                        <h3>{t('workspace.allCaughtUp')}</h3>
                                        <p>{t('noPendingApprovals')}</p>
                                    </div>
                                )}
                        </div>
                    </section>
                )}
                {canViewStores && (
                    <section className="dashboard-panel">
                        <PanelHeading
                            title={t('topPerformingStores')}
                            description={t('workspace.topStoresIntro')}
                            action={
                                <Link
                                    className="dashboard-text-link"
                                    to="/stores"
                                >
                                    {t('common:viewAll')}
                                    <ArrowUpRight
                                        size={15}
                                        className="rtl:-scale-x-100"
                                    />
                                </Link>
                            }
                        />
                        <div className="dashboard-ranked-list">
                            {stats.topStores?.length ? (
                                stats.topStores
                                    .slice(0, 5)
                                    .map((store, index) => (
                                        <Link
                                            to={detailPath('stores', store)}
                                            key={store.id}
                                            className="dashboard-ranked-item"
                                        >
                                            <span className="dashboard-rank">
                                                {String(index + 1).padStart(
                                                    2,
                                                    '0',
                                                )}
                                            </span>
                                            <span className="dashboard-product-image">
                                                {store.logo ? (
                                                    <img
                                                        src={store.logo}
                                                        alt=""
                                                    />
                                                ) : (
                                                    <Store size={18} />
                                                )}
                                            </span>
                                            <span className="dashboard-ranked-name">
                                                <strong>
                                                    {isRTL
                                                        ? store.nameAr ||
                                                          store.name
                                                        : store.name}
                                                </strong>
                                                <small>
                                                    {number(store.totalOrders)}{' '}
                                                    {t('totalOrders')}
                                                </small>
                                            </span>
                                            <span className="dashboard-ranked-revenue">
                                                {number(store.totalRevenue)}
                                                <small>
                                                    {t('common:storeCurrency')}
                                                </small>
                                            </span>
                                        </Link>
                                    ))
                            ) : (
                                <div className="dashboard-empty">
                                    <Store size={28} strokeWidth={1.4} />
                                    <h3>{t('workspace.noStores')}</h3>
                                    <p>{t('workspace.noStoresIntro')}</p>
                                </div>
                            )}
                        </div>
                    </section>
                )}
            </div>
            {canViewBilling && (
                <section className="dashboard-panel dashboard-subscriptions">
                    <PanelHeading
                        title={t('recentSubscriptions')}
                        description={t('workspace.subscriptionsIntro')}
                        action={
                            <Link
                                className="dashboard-text-link"
                                to="/billing-transactions"
                            >
                                {t('common:viewAll')}
                                <ArrowUpRight
                                    size={15}
                                    className="rtl:-scale-x-100"
                                />
                            </Link>
                        }
                    />
                    <div
                        className="dashboard-table-scroll"
                        role="region"
                        tabIndex={0}
                        aria-label={t('recentSubscriptions')}
                    >
                        <table className="dashboard-table">
                            <thead>
                                <tr>
                                    <th scope="col">{t('storeName')}</th>
                                    <th scope="col">{t('common:plan')}</th>
                                    <th scope="col">{t('common:status')}</th>
                                    <th scope="col">{t('common:date')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {stats.recentSubscriptions?.length ? (
                                    stats.recentSubscriptions
                                        .slice(0, 5)
                                        .map((sub) => (
                                            <tr key={sub.id}>
                                                <td>
                                                    <strong>
                                                        {isRTL
                                                            ? sub.storeNameAr ||
                                                              sub.storeName
                                                            : sub.storeName}
                                                    </strong>
                                                </td>
                                                <td>
                                                    {t(
                                                        `plans.${sub.plan?.toUpperCase()}`,
                                                        {
                                                            defaultValue:
                                                                sub.plan || '—',
                                                        },
                                                    )}
                                                </td>
                                                <td>
                                                    <span
                                                        className={`dashboard-plan-status ${sub.status?.toUpperCase() === 'ACTIVE' ? 'is-active' : ''}`}
                                                    >
                                                        {t(
                                                            `subscriptionStatus.${sub.status?.toUpperCase()}`,
                                                            {
                                                                defaultValue:
                                                                    sub.status ||
                                                                    '—',
                                                            },
                                                        )}
                                                    </span>
                                                </td>
                                                <td>
                                                    {new Date(
                                                        sub.createdAt,
                                                    ).toLocaleDateString(
                                                        i18n.language,
                                                        {
                                                            numberingSystem: 'latn',
                                                            month: 'short',
                                                            day: 'numeric',
                                                            year: 'numeric',
                                                        },
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                ) : (
                                    <tr>
                                        <td colSpan={4}>
                                            <div className="dashboard-empty">
                                                <CreditCard
                                                    size={28}
                                                    strokeWidth={1.4}
                                                />
                                                <p>
                                                    {t('noRecentSubscriptions')}
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}
            {canAnalyze && (
                <section className="dashboard-catalog">
                    <div className="dashboard-section-title">
                        <h2>{t('systemMetadata')}</h2>
                        <span>{t('workspace.allTime')}</span>
                    </div>
                    <div className="dashboard-catalog-metrics">
                        {infrastructure.map((metric) => (
                            <div key={metric.title}>
                                <metric.icon size={17} strokeWidth={1.6} />
                                <span>{metric.title}</span>
                                <strong>{number(metric.value)}</strong>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
