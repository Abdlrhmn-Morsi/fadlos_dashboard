import OneSignal from 'react-onesignal';
import React, {
    createContext,
    useContext,
    useEffect,
    useState,
    useCallback,
    useRef,
    useMemo,
} from 'react';
import api from '../../../services/api';
import { useAuth } from '../../../contexts/AuthContext';
import { UserRole } from '../../../types/user-role';
import { Permissions } from '../../../types/permissions';
import { useCache } from '../../../contexts/CacheContext';
import { toast } from '../../../utils/toast';
import { useTranslation } from 'react-i18next';

interface Notification {
    id: string;
    title: string;
    titleAr?: string;
    message: string;
    messageAr?: string;
    isRead: boolean;
    createdAt: string;
    type?: string;
    data?: any;
    imageUrl?: string;
}

interface NotificationContextType {
    unreadCount: number;
    notifications: Notification[];
    isLoading: boolean;
    markAsRead: (id: string) => Promise<void>;
    markAllAsRead: () => Promise<void>;
    fetchNotifications: (
        page?: number,
        markSeen?: boolean,
        filters?: any,
    ) => Promise<void>;
    fetchUnreadCount: (filters?: any) => Promise<void>;
    showNotificationList: boolean;
    setShowNotificationList: (show: boolean) => void;
    loginOneSignal: (userId: string) => Promise<void>;
    isAudioBlocked: boolean;
    activeFilters: any;
}

const NotificationContext = createContext<NotificationContextType | undefined>(
    undefined,
);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({
    children,
}) => {
    const [unreadCount, setUnreadCount] = useState(0);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [showNotificationList, setShowNotificationList] = useState(false);
    const [isAudioBlocked, setIsAudioBlocked] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const initialized = useRef(false);
    const { user: authUser, hasPermission } = useAuth(); // Get user and hasPermission from AuthContext
    const { t } = useTranslation(['dashboard', 'common']);
    const { getCache, setCache, invalidateCache } = useCache();

    const memoizedFilters = useMemo(() => {
        if (authUser?.role !== UserRole.EMPLOYEE) return {};

        // If employee has Store Management permissions, show all notifications related to their store
        if (
            hasPermission(Permissions.STORE_VIEW) ||
            hasPermission(Permissions.STORE_UPDATE)
        ) {
            return {}; // No type filter = see everything
        }

        const types: string[] = [];

        // If employee has Order permissions, show order notifications
        if (
            hasPermission(Permissions.ORDERS_VIEW) ||
            hasPermission(Permissions.ORDERS_UPDATE)
        ) {
            types.push('order');
        }

        // If employee has User Management (clients) permissions, show review notifications
        if (
            hasPermission(Permissions.CLIENTS_VIEW) ||
            hasPermission(Permissions.FOLLOWERS_VIEW) ||
            hasPermission(Permissions.USERS_UPDATE)
        ) {
            types.push('review');
        }

        // If no relevant permissions, return special marker
        if (types.length === 0) {
            return { __none__: true };
        }

        return { type: types.join(',') };
    }, [authUser?.role, hasPermission]);

    const filtersRef = useRef(memoizedFilters);
    useEffect(() => {
        filtersRef.current = memoizedFilters;
    }, [memoizedFilters]);

    const fetchUnreadCount = useCallback(async (filters?: any) => {
        if (filters?.__none__) {
            setUnreadCount(0);
            return;
        }
        try {
            const params = { ...filters };
            const response = await api.get('/notifications/unread-count', {
                params,
            });
            const count =
                response.data.data?.data?.unreadCount ??
                response.data.data?.unreadCount ??
                0;
            setUnreadCount(count);
        } catch (error) {
            // Silently handle
        }
    }, []);

    const fetchNotifications = useCallback(
        async (page = 1, markAll = false, filters?: any) => {
            if (filters?.__none__) {
                setNotifications([]);
                setIsLoading(false);
                return;
            }
            setIsLoading(true);
            const params: any = { page, limit: 10, ...filters };

            try {
                // Check cache for first page
                if (page === 1) {
                    const cacheKey = 'notifications';
                    const cachedData = getCache<Notification[]>(
                        cacheKey,
                        params,
                    );
                    if (cachedData && Array.isArray(cachedData)) {
                        console.log(
                            '[Cache] Loading notifications from cache:',
                            cachedData.length,
                        );
                        setNotifications(cachedData);
                        setIsLoading(false);

                        // If markAll is requested, make a separate API call to mark as seen
                        if (markAll) {
                            try {
                                await api.get('/notifications', {
                                    params: { ...params, markAll: true },
                                });
                                fetchUnreadCount(filters);
                            } catch (error) {
                                // Silently handle
                            }
                        } else {
                            fetchUnreadCount(filters);
                        }
                        return;
                    }
                    console.log('[Cache] No cached notifications found');
                }

                console.log('[API] Fetching notifications from API');

                // Add markAll to params if needed
                if (markAll) {
                    params.markAll = true;
                }

                const response = await api.get('/notifications', { params });
                const newNotifications =
                    response.data.data?.data || response.data.data || [];

                if (page === 1) {
                    setNotifications(
                        Array.isArray(newNotifications) ? newNotifications : [],
                    );
                    // Always cache first page (without markAll in the cache key)
                    const cacheParams = { page, limit: 10, ...filters };
                    setCache('notifications', newNotifications, cacheParams);
                } else {
                    setNotifications((prev) => [
                        ...prev,
                        ...(Array.isArray(newNotifications)
                            ? newNotifications
                            : []),
                    ]);
                }
                fetchUnreadCount(filters);
            } catch (error) {
                // Silently handle
            } finally {
                setIsLoading(false);
            }
        },
        [fetchUnreadCount, getCache, setCache],
    );

    const playNotificationSound = (soundPath = '/notification_sound.mp3') => {
        try {
            if (!audioRef.current) {
                audioRef.current = new Audio(soundPath);
            } else {
                audioRef.current.src = soundPath;
            }

            console.log('[NotificationSound] Attempting play:', soundPath);
            audioRef.current
                .play()
                .then(() => console.log('[NotificationSound] Success'))
                .catch((err) =>
                    console.warn('[NotificationSound] Blocked/Error:', err),
                );
        } catch (e) {
            // Silently handle
        }
    };

    const markAsRead = async (id: string) => {
        try {
            await api.patch(`/notifications/${id}/mark-read`);
            setNotifications((prev) =>
                prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
            );
            setUnreadCount((prev) => Math.max(0, prev - 1));
            // Invalidate cache when marking as read
            invalidateCache('notifications');
        } catch (error) {
            // Silently handle
        }
    };

    const markAllAsRead = async () => {
        try {
            await api.patch('/notifications/mark-all-read');
            setNotifications((prev) =>
                prev.map((n) => ({ ...n, isRead: true })),
            );
            setUnreadCount(0);
            // Invalidate cache when marking all as read
            invalidateCache('notifications');
        } catch (error) {
            // Silently handle
        }
    };

    const loginOneSignal = async (userId: string) => {
        try {
            await OneSignal.login(userId);
            const isOptedIn = OneSignal.User.PushSubscription.optedIn;
            if (!isOptedIn) {
                OneSignal.User.PushSubscription.optIn();
            }
        } catch (error) {
            // Silently handle
        }
    };

    // Initial Fetch when filters are ready
    useEffect(() => {
        if (authUser && authUser.id) {
            fetchUnreadCount(memoizedFilters);
            fetchNotifications(1, false, memoizedFilters);
        }
    }, [authUser?.id, memoizedFilters, fetchUnreadCount, fetchNotifications]);

    // Initialization Logic (Audio & OneSignal)
    useEffect(() => {
        if (!authUser) {
            setNotifications([]);
            setUnreadCount(0);
            initialized.current = false;
            try {
                if (OneSignal.User.externalId) {
                    OneSignal.logout();
                }
            } catch (e) {}
            return;
        }

        if (initialized.current) return;
        initialized.current = true;

        const unlockAudio = () => {
            // Create a temporary silent audio to unlock the browser's audio policy
            const silentAudio = new Audio(
                'data:audio/wav;base64,UklGRigAAABXQVZFRm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAA==',
            );
            silentAudio
                .play()
                .then(() => {
                    setIsAudioBlocked(false);
                })
                .catch((err) => {
                    if (err.name === 'NotAllowedError') {
                        setIsAudioBlocked(true);
                    }
                });

            window.removeEventListener('click', unlockAudio);
            window.removeEventListener('keydown', unlockAudio);
            window.removeEventListener('touchstart', unlockAudio);
        };

        window.addEventListener('click', unlockAudio);
        window.addEventListener('keydown', unlockAudio);
        window.addEventListener('touchstart', unlockAudio);

        const initOneSignal = async () => {
            try {
                await OneSignal.init({
                    appId:
                        (import.meta as any).env.VITE_ONESIGNAL_APP_ID ||
                        '02d9099a-d519-499a-9768-1a4010512a3f',
                    allowLocalhostAsSecureOrigin: true,
                });

                OneSignal.Slidedown.promptPush();

                // Use authUser instead of localStorage
                if (authUser && authUser.id) {
                    if (OneSignal.User.externalId !== authUser.id) {
                        await OneSignal.login(authUser.id);
                    }
                }

                OneSignal.Notifications.addEventListener(
                    'foregroundWillDisplay',
                    (event) => {
                        console.log(
                            '[OneSignal] Foreground Notification:',
                            event.notification,
                        );
                        const notification = event.notification;
                        const data = notification.additionalData as any;
                        console.log('[OneSignal] Additional Data:', data);

                        // Determine which sound to play
                        let soundToPlay = '/notification_sound.mp3';
                        if (
                            data &&
                            (data.type === 'order' ||
                                data.trigger === 'new_order' ||
                                data.isOrder === true)
                        ) {
                            soundToPlay = '/notification_sound_order.mp3';

                            if (
                                data.trigger === 'new_order' ||
                                (data.type === 'order' &&
                                    !data.actionType &&
                                    !data.trigger)
                            ) {
                                toast.success(t('dashboard:newOrderTitle'));
                            } else if (
                                data.actionType === 'DRIVER_ORDER_REJECTED'
                            ) {
                                toast.error(
                                    notification.title ||
                                        t('dashboard:driverRejectedOrder'),
                                );
                            } else {
                                // General order update
                                toast(
                                    notification.title ||
                                        t('dashboard:orderUpdated'),
                                );
                            }
                        }

                        playNotificationSound(soundToPlay);
                        // Invalidate cache when new notification arrives
                        invalidateCache('notifications');
                        // Use latest filters from the ref
                        fetchUnreadCount(filtersRef.current);
                        fetchNotifications(1, false, filtersRef.current);
                    },
                );
            } catch (error) {
                // OneSignal initialization failed
            }
        };

        initOneSignal();

        return () => {
            window.removeEventListener('click', unlockAudio);
            window.removeEventListener('keydown', unlockAudio);
            window.removeEventListener('touchstart', unlockAudio);
        };
    }, [authUser?.id]); // Only initialize when user ID changes

    return (
        <NotificationContext.Provider
            value={{
                unreadCount,
                notifications,
                isLoading,
                markAsRead,
                markAllAsRead,
                fetchUnreadCount,
                fetchNotifications,
                showNotificationList,
                setShowNotificationList,
                loginOneSignal,
                isAudioBlocked,
                activeFilters: memoizedFilters,
            }}
        >
            {children}
        </NotificationContext.Provider>
    );
};

export const useNotification = () => {
    const context = useContext(NotificationContext);
    if (!context) {
        throw new Error(
            'useNotification must be used within a NotificationProvider',
        );
    }
    return context;
};
