import React, { useEffect, useState } from 'react';
import { useRecoilState } from 'recoil';
import { fetchDashboardStats } from './api/dashboard.api';
import { getMyStore } from '../stores/api/stores.api';
import {
    getMySubscriptionUsage,
    SubscriptionUsage,
} from '../subscriptions/api/subscriptions.api';
import { AlertCircle } from 'lucide-react';
import { UserRole } from '../../types/user-role';
import {
    dashboardStatsState,
    dashboardLoadingState,
    dashboardErrorState,
    dashboardChartDataState,
} from './store/dashboard.store';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { useCache } from '../../contexts/CacheContext';
import AdminDashboard from './components/AdminDashboard';
import StoreDashboard from './components/StoreDashboard';
import clsx from 'clsx';
import { useLanguage } from '../../contexts/LanguageContext';

const Dashboard: React.FC = () => {
    const { t } = useTranslation(['dashboard', 'common']);
    const { isRTL } = useLanguage();
    const [stats, setStats] = useRecoilState(dashboardStatsState);
    const [loading, setLoading] = useRecoilState(dashboardLoadingState);
    const [error, setError] = useRecoilState(dashboardErrorState);
    const [chartData, setChartData] = useRecoilState(dashboardChartDataState);
    const [attempt, setAttempt] = useState(0);
    const [storeDetails, setStoreDetails] = useState<any>(null);
    const [subscription, setSubscription] = useState<SubscriptionUsage | null>(
        null,
    );
    const { getCache, setCache } = useCache();
    const { user, hasPermission } = useAuth();

    useEffect(() => {
        const loadDashboardData = async () => {
            if (!user) return;
            setLoading(true);
            try {
                const dashboardCacheKey = `dashboard-stats-v4-${user.role}`;
                const storeCacheKey = 'store-details';

                // Fetch Dashboard Stats (Unified API handles role-based logic)
                const cachedStats = getCache<any>(dashboardCacheKey);
                let dashboardData;
                if (cachedStats) {
                    dashboardData = cachedStats;
                } else {
                    dashboardData = await fetchDashboardStats(user);
                    setCache(dashboardCacheKey, dashboardData);
                }
                setStats(dashboardData);

                // Handle Chart Data
                const data = dashboardData.chartData || [];
                if (data.length === 0) {
                    const skeletonData = [];
                    for (let i = 6; i >= 0; i--) {
                        const d = new Date();
                        d.setDate(d.getDate() - i);
                        skeletonData.push({
                            label: d.toLocaleDateString('sv-SE'),
                            revenue: 0,
                        });
                    }
                    setChartData(skeletonData);
                } else {
                    setChartData(data);
                }

                // Role-Specific Additional Data
                if (
                    user?.role === UserRole.STORE_OWNER ||
                    user?.role === UserRole.EMPLOYEE
                ) {
                    // Fetch Store Details
                    const cachedStore = getCache<any>(storeCacheKey);
                    if (cachedStore) {
                        setStoreDetails(cachedStore);
                    } else {
                        try {
                            const storeData = await getMyStore();
                            setStoreDetails(storeData);
                            setCache(storeCacheKey, storeData);
                        } catch (e) {
                            console.warn('Store fetch failed', e);
                        }
                    }

                    // Fetch Subscription for Store Owners
                    if (user?.role === UserRole.STORE_OWNER) {
                        const subCacheKey = 'subscription-usage';
                        const cachedSub =
                            getCache<SubscriptionUsage>(subCacheKey);
                        if (cachedSub) {
                            setSubscription(cachedSub);
                        } else {
                            try {
                                const subData = await getMySubscriptionUsage();
                                setSubscription(subData as SubscriptionUsage);
                                setCache(subCacheKey, subData);
                            } catch (e) {
                                console.warn('Sub fetch failed', e);
                            }
                        }
                    }
                }

                setError(null);
            } catch (err: any) {
                console.error('Dashboard load error:', err);
                setError(t('failedToLoad'));
            } finally {
                setLoading(false);
            }
        };

        loadDashboardData();
    }, [
        user,
        attempt,
        getCache,
        setCache,
        setChartData,
        setError,
        setLoading,
        setStats,
        t,
    ]);

    if (loading || !user)
        return (
            <div
                className="dashboard-page dashboard-loading"
                role="status"
                aria-label={t('workspace.loading')}
                aria-busy="true"
            >
                <span className="sr-only">{t('workspace.loading')}</span>
                <div className="dashboard-loading-title" />
                <div className="dashboard-loading-intro" />
                <div className="dashboard-metrics">
                    {Array.from({ length: 4 }, (_, index) => (
                        <div className="dashboard-loading-metric" key={index} />
                    ))}
                </div>
                <div className="dashboard-loading-chart" />
            </div>
        );

    if (error)
        return (
            <div className="dashboard-page">
                <div
                    className="dashboard-panel dashboard-empty dashboard-load-error"
                    role="alert"
                >
                    <AlertCircle size={30} strokeWidth={1.4} />
                    <h1>{error}</h1>
                    <p>{t('workspace.loadErrorIntro')}</p>
                    <button
                        type="button"
                        className="dashboard-button"
                        onClick={() => setAttempt((value) => value + 1)}
                    >
                        {t('workspace.retry')}
                    </button>
                </div>
            </div>
        );

    return (
        <div
            className={clsx(
                'dashboard-page dashboard-motion min-h-full transition-colors',
                isRTL ? 'font-arabic' : 'font-sans',
            )}
        >
            {user.role === UserRole.SUPER_ADMIN ||
            user.role === UserRole.ADMIN ? (
                <AdminDashboard stats={stats} />
            ) : (
                <StoreDashboard
                    stats={stats}
                    user={user}
                    storeDetails={storeDetails}
                    subscription={subscription}
                    hasPermission={hasPermission}
                />
            )}
        </div>
    );
};

export default Dashboard;
