import React from 'react';
import { Bell } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

export const NotificationBadge = () => {
    const {
        unreadCount,
        showNotificationList,
        setShowNotificationList,
        isAudioBlocked,
    } = useNotification();
    const { t } = useTranslation(['common', 'dashboard']);

    return (
        <div className="relative">
            <button
                type="button"
                className={
                    'workspace-button ' +
                    (clsx(
                        'dashboard-notification-trigger relative p-2 text-slate-600 dark:text-slate-500 hover:text-primary transition-colors',
                        isAudioBlocked && 'text-primary',
                    ) || '')
                }
                onClick={() => setShowNotificationList(!showNotificationList)}
                title={
                    isAudioBlocked
                        ? t('dashboard:workspace.notificationSounds')
                        : t('notifications')
                }
                aria-expanded={showNotificationList}
                aria-controls="dashboard-notifications"
            >
                <span className="sr-only">{t('notifications')}</span>
                <Bell
                    className={clsx(
                        'h-[18px] w-[18px]',
                        isAudioBlocked && 'text-red-500',
                    )}
                    aria-hidden="true"
                />
                {unreadCount > 0 && (
                    <span
                        className={clsx(
                            'dashboard-notification-count',
                            unreadCount > 99 ? 'px-1.5' : 'px-2',
                        )}
                    >
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
            </button>
        </div>
    );
};
