import { dispatchNotificationContent } from '../dispatch-notification-content';
import { driverNotificationRoute, dispatchNotificationRoute } from '../driver-notification-route';
import { useAuth } from '../../../contexts/AuthContext';
import { Permissions } from '../../../types/permissions';
import { formatClock } from '../../../utils/time-format';
import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import { useCallback, useRef, useEffect } from 'react';
import { useNotification } from '../context/NotificationContext';
import {
    X,
    Route,
    FileText,
    ShoppingBag,
    UserPlus,
    Info,
    BellOff,
    Bell,
    Volume2,
    Play,
} from 'lucide-react';
import clsx from 'clsx';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';

// Icons mapping based on type
const getIcon = (type: string) => {
    switch (type) {
        case 'dispatch':
            return <Route className="h-5 w-5 text-primary" aria-hidden="true" />;
        case 'order':
            return <ShoppingBag className="h-5 w-5 text-primary" />;
        case 'review':
            return <FileText className="h-5 w-5 text-primary" />;
        case 'follow':
            return <UserPlus className="h-5 w-5 text-primary" />;
        default:
            return <Info className="h-5 w-5 text-slate-500" />;
    }
};

export const NotificationList = () => {
    const {
        notifications,
        isLoading,
        showNotificationList,
        setShowNotificationList,
        markAsRead,
        fetchNotifications,
        activeFilters,
        browserPushState,
        soundEnabled,
        isAudioBlocked,
        enableNotificationSound,
        disableNotificationSound,
        enableBrowserPush,
        disableBrowserPush,
    } = useNotification();
    const navigate = useNavigate();
    const { hasPermission } = useAuth();
    const { t } = useTranslation(['common', 'dashboard']);
    const { isRTL } = useLanguage();

    const closeList = useCallback(() => {
        setShowNotificationList(false);
        document
            .querySelector<HTMLButtonElement>(
                '[aria-controls="dashboard-notifications"]',
            )
            ?.focus();
    }, [setShowNotificationList]);
    const displayNotifications = notifications.map(notice => dispatchNotificationContent(notice, t));

    const wrapperRef = useRef<HTMLDivElement>(null);

    // Close on click outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                wrapperRef.current &&
                !wrapperRef.current.contains(event.target as Node) &&
                !(event.target as Element).closest(
                    '[aria-controls="dashboard-notifications"]',
                )
            ) {
                setShowNotificationList(false);
            }
        }
        const onEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') closeList();
        };
        if (showNotificationList) {
            document.addEventListener('keydown', onEscape);
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', onEscape);
        };
    }, [showNotificationList, setShowNotificationList, closeList]);

    useEffect(() => {
        if (showNotificationList) {
            // When list opens, fetch and mark all as read
            fetchNotifications(1, true, activeFilters);
        }
    }, [showNotificationList, fetchNotifications, activeFilters]);

    if (!showNotificationList) return null;

    return (
        <div
            id="dashboard-notifications"
            role="region"
            aria-label={t('notifications')}
            ref={wrapperRef}
            className={clsx(
                'dashboard-notification-list absolute mt-3 w-80 md:w-96 bg-white dark:bg-slate-900 z-50 overflow-hidden',
                isRTL ? 'left-0' : 'right-0',
            )}
        >
            <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center bg-gray-50 dark:bg-slate-800/50">
                <h2 className="workspace-section-title text-sm font-semibold text-gray-900 dark:text-white">
                    {t('notifications')}
                </h2>
                <button
                    type="button"
                    onClick={closeList}
                    aria-label={t('dashboard:workspace.closeNotifications')}
                    className="workspace-icon-button"
                >
                    <X size={17} />
                </button>
            </div>

            <div className="dashboard-notification-controls">
                <div className="dashboard-notification-setting">
                    <Volume2 size={17} aria-hidden="true" />
                    <span id="notification-sound-label">{t('dashboard:notificationControls.sound')}</span>
                    <button type="button" className="dashboard-notification-test" disabled={!soundEnabled} onClick={() => void enableNotificationSound()} aria-label={t('dashboard:notificationAudio.test')} title={t('dashboard:notificationAudio.test')}>
                        <Play size={14} aria-hidden="true" />
                    </button>
                    <button type="button" role="switch" aria-checked={soundEnabled} aria-labelledby="notification-sound-label" aria-describedby={isAudioBlocked ? 'notification-sound-help' : undefined} className="dashboard-notification-switch" onClick={() => soundEnabled ? disableNotificationSound() : void enableNotificationSound()}>
                        <span className="dashboard-notification-switch-state">{t(`dashboard:notificationControls.${soundEnabled ? 'on' : 'off'}`)}</span>
                        <span className="dashboard-notification-switch-track" aria-hidden="true"><span /></span>
                    </button>
                </div>
                {isAudioBlocked && <p id="notification-sound-help" role="status" className="dashboard-notification-help">{t('dashboard:notificationControls.soundBlocked')}</p>}
                <div className="dashboard-notification-setting">
                    <Bell size={17} aria-hidden="true" />
                    <span id="notification-browser-label">{t('dashboard:notificationControls.browser')}</span>
                    <button type="button" role="switch" aria-checked={browserPushState === 'enabled'} aria-labelledby="notification-browser-label" aria-describedby={['blocked', 'failed', 'unavailable'].includes(browserPushState) ? 'notification-browser-help' : undefined} disabled={['pending', 'blocked', 'unavailable'].includes(browserPushState)} className="dashboard-notification-switch" onClick={() => void (browserPushState === 'enabled' ? disableBrowserPush() : enableBrowserPush())}>
                        <span className="dashboard-notification-switch-state">{t(`dashboard:notificationControls.${browserPushState === 'enabled' ? 'on' : browserPushState === 'pending' ? 'pending' : 'off'}`)}</span>
                        <span className="dashboard-notification-switch-track" aria-hidden="true"><span /></span>
                    </button>
                </div>
                {['blocked', 'failed', 'unavailable'].includes(browserPushState) && <p id="notification-browser-help" role="status" className="dashboard-notification-help">{t(`dashboard:notificationControls.${browserPushState}`)}</p>}
            </div>

            <div className="max-h-96 overflow-y-auto">
                {isLoading && displayNotifications.length === 0 ? (
                    <LoadingSkeleton variant="section" />
                ) : displayNotifications.length === 0 ? (
                    <div className="p-8 text-center text-slate-600 dark:text-slate-300 text-sm flex flex-col items-center">
                        <BellOff size={28} strokeWidth={1.4} />
                        <span className="mt-2 text-slate-600 dark:text-slate-300">
                            {t('noNotifications')}
                        </span>
                    </div>
                ) : (
                    <ul>
                        {displayNotifications.map((notification) => (
                            <li
                                key={notification.id}
                                className={clsx(
                                    'p-4 border-b border-gray-100 dark:border-slate-800 last:border-0 hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer relative group',
                                    !notification.isRead ? 'bg-primary/5' : '',
                                )}
                            >
                                <button
                                    type="button"
                                    className="workspace-button w-full text-start"
                                    onClick={() => {
                                        markAsRead(notification.id);
                                        const path = dispatchNotificationRoute(notification, hasPermission(Permissions.ORDERS_ASSIGN_DRIVER)) || driverNotificationRoute(
                                            notification,
                                            hasPermission(
                                                Permissions.DELIVERY_DRIVERS_VIEW,
                                            ),
                                        );
                                        if (path) {
                                            setShowNotificationList(false);
                                            navigate(path);
                                        }
                                    }}
                                >
                                    <div className="flex items-start space-x-3 rtl:space-x-reverse">
                                        <div className="flex-shrink-0 mt-1">
                                            {notification.imageUrl ? (
                                                <img
                                                    src={notification.imageUrl}
                                                    alt="Image"
                                                    aria-hidden="true"
                                                    className="h-8 w-8 rounded-full object-cover"
                                                />
                                            ) : (
                                                getIcon(
                                                    notification.data?.type === 'DISPATCH_EXCEPTION' ? 'dispatch' : notification.type?.toLowerCase() || 'info',
                                                )
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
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
                                            <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                                                {isRTL && notification.messageAr
                                                    ? notification.messageAr
                                                    : notification.message}
                                            </p>
                                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                                                {new Date(
                                                    notification.createdAt,
                                                ).toLocaleDateString(
                                                    isRTL ? 'ar-EG' : 'en-US',
                                                    { numberingSystem: 'latn' },
                                                )}{' '}
                                                {formatClock(
                                                    notification.createdAt,
                                                    isRTL ? 'ar-EG' : 'en-US',
                                                )}
                                            </p>
                                        </div>
                                        {!notification.isRead && (
                                            <div className="flex-shrink-0 self-center">
                                                <div className="h-2 w-2 bg-primary rounded-full"></div>
                                            </div>
                                        )}
                                    </div>
                                </button>
                            </li>
                        ))}
                        <li className="p-2 text-center">
                            <button
                                className="workspace-button text-xs text-slate-600 dark:text-slate-300 hover:text-gray-700 dark:hover:text-slate-200"
                                onClick={() =>
                                    fetchNotifications(
                                        Math.ceil(notifications.length / 10) +
                                            1,
                                        false,
                                        activeFilters,
                                    )
                                }
                                aria-label={String(t('loadMore'))}
                            >
                                {t('loadMore')}
                            </button>
                        </li>
                    </ul>
                )}
            </div>
            <div className="p-3 border-t border-gray-100 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/50 text-center">
                <button
                    onClick={() => {
                        setShowNotificationList(false);
                        navigate('/notifications');
                    }}
                    className="workspace-button text-sm font-medium text-primary hover:underline"
                    aria-label={String(t('viewAllNotifications'))}
                >
                    {t('viewAllNotifications')}
                </button>
            </div>
        </div>
    );
};
