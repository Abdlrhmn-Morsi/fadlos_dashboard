import { dispatchNotificationContent } from '../dispatch-notification-content';
import { driverNotificationRoute, dispatchNotificationRoute } from '../driver-notification-route';
import { formatClock } from '../../../utils/time-format';
import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import React, { useEffect, useMemo } from 'react';
import { useNotification } from '../context/NotificationContext';
import { Check, Bell, BellOff, ArrowRight, ArrowLeft } from 'lucide-react';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { UserRole } from '../../../types/user-role';
import { Permissions } from '../../../types/permissions';
import { toast } from '../../../utils/toast';

export const NotificationPage = () => {
    const {
        notifications,
        isLoading,
        markAllAsRead,
        markAsRead,
        fetchNotifications,
        activeFilters,
    } = useNotification();
    const { user, hasPermission } = useAuth();
    const navigate = useNavigate();
    const { isRTL } = useLanguage();
    const { t } = useTranslation('common');

    const displayNotifications = notifications.map(notice => dispatchNotificationContent(notice, t));

    useEffect(() => {
        fetchNotifications(1, true, activeFilters);
    }, [fetchNotifications, activeFilters]);

    // Reset pagination to first page or handle deeper pagination logic if needed
    // For now we rely on the context fetching logic which appends

    const handleNotificationClick = (notification: any) => {
        markAsRead(notification.id);

        const driverRoute = dispatchNotificationRoute(notification, hasPermission(Permissions.ORDERS_ASSIGN_DRIVER)) || driverNotificationRoute(
            notification,
            hasPermission(Permissions.DELIVERY_DRIVERS_VIEW),
        );
        if (driverRoute) {
            navigate(driverRoute);
            return;
        }

        // Navigation logic based on type
        if (notification.type === 'order') {
            const orderId =
                notification.data?.order?.id ||
                notification.data?.order?.orderId;
            if (orderId) {
                if (
                    hasPermission(Permissions.ORDERS_VIEW) ||
                    hasPermission(Permissions.CLIENTS_VIEW) ||
                    hasPermission(Permissions.FOLLOWERS_VIEW)
                ) {
                    navigate(`/orders/${orderId}`);
                } else {
                    toast.error(t('common:noPermission'));
                }
            }
        } else if (notification.type === 'review') {
            navigate(`/reviews`);
        } else if (notification.type === 'follow') {
            navigate(`/followers`);
        } else if (notification.data?.isStore && notification.data?.store?.id) {
            navigate(`/stores`); // Super admin logic
        }
    };

    return (
        <div className="workspace-page p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="workspace-page-title text-2xl font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                    {t('notificationsTitle')}
                </h1>
                {user?.role !== UserRole.EMPLOYEE &&
                    notifications.length > 0 && (
                        <button
                            onClick={markAllAsRead}
                            className="workspace-button text-sm font-medium text-primary hover:text-primary dark:text-primary dark:hover:text-primary-light flex items-center gap-1"
                            aria-label={String(t('markAllAsRead'))}
                        >
                            <Check className="w-4 h-4" />
                            {t('markAllAsRead')}
                        </button>
                    )}
            </div>

            <div className="workspace-panel bg-white dark:bg-slate-900 rounded-xl shadow-none border border-gray-200 dark:border-slate-800 overflow-hidden">
                {isLoading && displayNotifications.length === 0 ? (
                    <LoadingSkeleton variant="section" />
                ) : displayNotifications.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 dark:text-slate-500 flex flex-col items-center">
                        <BellOff className="w-12 h-12 text-slate-500 dark:text-slate-600 mb-4" />
                        <h3 className="workspace-card-title text-lg font-medium text-gray-900 dark:text-white">
                            {t('noNotifications')}
                        </h3>
                        <p className="mt-1">{t('caughtUp')}</p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100 dark:divide-slate-800">
                        {displayNotifications.map((notification) => (
                            <div
                                key={notification.id}
                                onClick={() =>
                                    handleNotificationClick(notification)
                                }
                                className={clsx(
                                    'p-4 hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer flex gap-4 items-start',
                                    !notification.isRead
                                        ? 'bg-primary/5 dark:bg-primary'
                                        : '',
                                )}
                            >
                                <div className="flex-shrink-0 mt-1">
                                    {notification.imageUrl ? (
                                        <img
                                            src={notification.imageUrl}
                                            alt="Image"
                                            aria-hidden="true"
                                            className="w-10 h-10 rounded-full object-cover border border-gray-200 dark:border-slate-700"
                                        />
                                    ) : (
                                        <div
                                            className={clsx(
                                                'w-10 h-10 rounded-full flex items-center justify-center',
                                                notification.type === 'order'
                                                    ? 'bg-primary/10 text-primary dark:bg-primary dark:text-primary'
                                                    : notification.type ===
                                                        'review'
                                                      ? 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400'
                                                      : notification.type ===
                                                          'follow'
                                                        ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400'
                                                        : 'bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-500',
                                            )}
                                        >
                                            <Bell className="w-5 h-5" />
                                        </div>
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-start">
                                        <p
                                            className={clsx(
                                                'text-sm font-medium text-gray-900 dark:text-white',
                                                !notification.isRead &&
                                                    'font-semibold',
                                            )}
                                        >
                                            {isRTL && notification.titleAr
                                                ? notification.titleAr
                                                : notification.title}
                                        </p>
                                        <span className="text-xs text-slate-500 dark:text-slate-500 whitespace-nowrap ml-2">
                                            {new Date(
                                                notification.createdAt,
                                            ).toLocaleDateString(isRTL ? 'ar-EG' : 'en-US', {
                                                numberingSystem: 'latn',
                                            })}{' '}
                                            {formatClock(
                                                notification.createdAt,
                                                isRTL ? 'ar-EG' : 'en-US',
                                            )}
                                        </span>
                                    </div>
                                    <p className="text-sm text-gray-600 dark:text-slate-500 mt-1">
                                        {isRTL && notification.messageAr
                                            ? notification.messageAr
                                            : notification.message}
                                    </p>
                                </div>
                                {!notification.isRead && (
                                    <div className="flex-shrink-0 self-center">
                                        <div className="w-2.5 h-2.5 bg-primary rounded-full"></div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {/* Load More Button */}
                {notifications.length > 0 && (
                    <div className="p-4 border-t border-gray-100 dark:border-slate-800 text-center">
                        <button
                            onClick={() =>
                                fetchNotifications(
                                    Math.ceil(notifications.length / 10) + 1,
                                    false,
                                    activeFilters,
                                )
                            }
                            className="workspace-button text-sm text-primary hover:text-primary dark:text-primary dark:hover:text-primary-light font-medium"
                            aria-label={String(t('loadEarlierNotifications'))}
                        >
                            {t('loadEarlierNotifications')}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};
