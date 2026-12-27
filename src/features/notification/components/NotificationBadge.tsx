import React from 'react';
import { Bell, BellOff, VolumeX } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

export const NotificationBadge = () => {
    const {
        unreadCount,
        showNotificationList,
        setShowNotificationList,
        soundEnabled,
        isAudioBlocked,
        enableNotificationSound,
        browserPushState,
    } = useNotification();
    const browserWarning = ['disabled', 'blocked', 'failed', 'unavailable', 'install-required'].includes(browserPushState);
    const browserLabel = browserPushState === 'install-required' ? 'installForNotifications' : browserPushState === 'blocked' ? 'notificationsBlocked' : browserPushState === 'unavailable' ? 'notificationsUnavailable' : 'notificationsOff';
    const { t } = useTranslation(['common', 'dashboard']);

    const soundWarning = !soundEnabled || isAudioBlocked;
    const soundLabel = soundEnabled && isAudioBlocked ? 'soundNeedsActivation' : 'soundOff';
    const details = [soundWarning && t(`dashboard:notificationControls.${soundLabel}`), browserWarning && t(`dashboard:notificationControls.${browserLabel}`)].filter(Boolean).join(' · ');
    const statusLabel = !soundEnabled && browserWarning ? 'alertsOff' : browserWarning ? browserLabel : soundLabel;
    const StatusIcon = browserWarning ? BellOff : VolumeX;

    return (
        <div className="dashboard-notification-toolbar">
            <button
                type="button"
                className={
                    'workspace-button ' +
                    (clsx(
                        'dashboard-notification-trigger relative p-2 text-slate-600 dark:text-slate-500 hover:text-primary transition-colors',
                    ) || '')
                }
                onClick={() => setShowNotificationList(!showNotificationList)}
                title={[t('notifications'), details].filter(Boolean).join(' · ')}
                data-needs-attention={soundWarning || browserWarning || undefined}
                aria-describedby="dashboard-unread-count dashboard-alert-state"
                aria-expanded={showNotificationList}
                aria-controls={showNotificationList ? 'dashboard-notifications' : undefined}
            >
                <span className="sr-only">{t('notifications')}</span>
                <Bell
                    className="h-[18px] w-[18px]"
                    aria-hidden="true"
                />
                {unreadCount > 0 && (
                    <span
                        aria-hidden="true"
                        className={clsx(
                            'dashboard-notification-count',
                            unreadCount > 99 ? 'px-1.5' : 'px-2',
                        )}
                    >
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
            </button>
            {(soundWarning || browserWarning) && (
                <button
                    type="button"
                    className="dashboard-notification-warning"
                    aria-controls={showNotificationList ? 'dashboard-notifications' : undefined}
                    aria-expanded={showNotificationList}
                    aria-label={`${t('dashboard:notificationControls.openSettings')}: ${details}`}
                    onClick={() => {
                        setShowNotificationList(true);
                        if (soundEnabled && isAudioBlocked) void enableNotificationSound();
                    }}
                    title={details}
                >
                    <span className="dashboard-notification-warning-content" aria-hidden="true">
                        <StatusIcon size={13} />
                        <span className="dashboard-notification-warning-label">{t(`dashboard:notificationControls.${statusLabel}`)}</span>
                    </span>
                </button>
            )}
            <span id="dashboard-unread-count" className="sr-only" role="status" aria-live="polite" aria-atomic="true">{unreadCount > 0 ? t('dashboard:notificationAudio.unread', { count: unreadCount }) : ''}</span>
            <span id="dashboard-alert-state" className="sr-only">{details}</span>
        </div>
    );
};
