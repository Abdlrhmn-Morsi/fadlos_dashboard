import { observeDashboardEvents, notifyOrdersChanged } from '../live/dashboard-events';
import { claimNotificationAlert } from '../live/notification-alerts';
import {
    observeDashboardPush,
    enableDashboardPush,
    stopDashboardPush,
    type BrowserPushState,
} from '../push/dashboard-push';
import { useNavigate } from 'react-router-dom';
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
    ) => Promise<Notification[] | undefined>;
    fetchUnreadCount: (filters?: any) => Promise<void>;
    showNotificationList: boolean;
    setShowNotificationList: (show: boolean) => void;
    browserPushState: BrowserPushState;
    enableBrowserPush: () => Promise<void>;
    disableBrowserPush: () => Promise<void>;
    isAudioBlocked: boolean;
    soundEnabled: boolean;
    enableNotificationSound: () => Promise<void>;
    disableNotificationSound: () => void;
    activeFilters: any;
}

function isSoundMuted(accountId?: string): boolean {
    if (!accountId) return true;
    try { return localStorage.getItem(`fadlos.sound.muted.${accountId}`) === 'true'; }
    catch { return false; }
}

const NotificationContext = createContext<NotificationContextType | undefined>(
    undefined,
);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({
    children,
}) => {
    const { user: authUser, hasPermission } = useAuth();
    const [unreadCount, setUnreadCount] = useState(0);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [showNotificationList, setShowNotificationList] = useState(false);
    const [isAudioBlocked, setIsAudioBlocked] = useState(false);
    const [soundEnabled, setSoundEnabled] = useState(() => !isSoundMuted(authUser?.id));
    const accountRef = useRef<string | undefined>();
    const inboxRevision = useRef(0);
    const countRevision = useRef(0);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const soundMuted = useRef(!soundEnabled);
    const audioRevision = useRef(0);
    const [browserPushState, setBrowserPushState] =
        useState<BrowserPushState>('unavailable');
    const navigate = useNavigate();
    accountRef.current = authUser?.id;
    const { t, i18n } = useTranslation(['dashboard', 'common']);
    const { setCache, invalidateCache } = useCache();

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
        const account = accountRef.current;
        const revision = ++countRevision.current;
        if (!account || filters?.__none__) { setUnreadCount(0); return; }
        try {
            const response = await api.get('/notifications/unread-count', { params: { ...filters } });
            const count = response.data.data?.data?.unreadCount ?? response.data.data?.unreadCount ?? response.data.unreadCount ?? 0;
            if (accountRef.current === account && revision === countRevision.current) setUnreadCount(Number(count) || 0);
        } catch { /* Keep the last confirmed count while offline. */ }
    }, []);

    const fetchNotifications = useCallback(async (page = 1, markAll = false, filters?: any, quiet = false): Promise<Notification[] | undefined> => {
        const account = accountRef.current;
        const revision = ++inboxRevision.current;
        if (!account || filters?.__none__) { setNotifications([]); setIsLoading(false); return []; }
        if (!quiet) setIsLoading(true);
        try {
            // Always ask the inbox for canonical data; a cache hit must never hide a new order.
            const response = await api.get('/notifications', { params: { page, limit: 10, ...filters, ...(markAll ? { markAll: true } : {}) } });
            const body = response.data.data?.data ?? response.data.data ?? [];
            const rows: Notification[] = Array.isArray(body) ? body : [];
            if (accountRef.current !== account || revision !== inboxRevision.current) return;
            setNotifications(previous => page === 1 ? rows : [...previous, ...rows.filter(row => !previous.some(item => item.id === row.id))]);
            if (page === 1) setCache('notifications', rows, { page, limit: 10, ...filters });
            void fetchUnreadCount(filters);
            return rows;
        } catch { /* Keep populated content during transient failures. */ }
        finally { if (accountRef.current === account && revision === inboxRevision.current) setIsLoading(false); }
    }, [fetchUnreadCount, setCache]);

    const playNotificationSound = useCallback(async (soundPath = '/notification_sound.mp3') => {
        const account = accountRef.current;
        if (!account || soundMuted.current) return;
        const revision = ++audioRevision.current;
        try {
            if (!audioRef.current) audioRef.current = new Audio(soundPath);
            else if (!audioRef.current.src.endsWith(soundPath)) audioRef.current.src = soundPath;
            audioRef.current.currentTime = 0;
            await audioRef.current.play();
            if (accountRef.current === account && revision === audioRevision.current && !soundMuted.current) { setIsAudioBlocked(false); }
        } catch {
            if (accountRef.current === account && revision === audioRevision.current && !soundMuted.current) { setIsAudioBlocked(true); }
        }
    }, []);
    // Keep playback in the switch/test gesture so browsers can unlock audio.
    const enableNotificationSound = useCallback(() => {
        if (!accountRef.current) return Promise.resolve();
        soundMuted.current = false;
        setSoundEnabled(true);
        try { localStorage.removeItem(`fadlos.sound.muted.${accountRef.current}`); } catch { /* Session-only when storage is unavailable. */ }
        return playNotificationSound('/notification_sound_order.mp3');
    }, [playNotificationSound]);
    const disableNotificationSound = useCallback(() => {
        soundMuted.current = true;
        ++audioRevision.current;
        audioRef.current?.pause();
        setSoundEnabled(false);
        setIsAudioBlocked(false);
        try { localStorage.setItem(`fadlos.sound.muted.${accountRef.current}`, 'true'); } catch { /* Keep the current session muted. */ }
    }, []);

    // The preference belongs to the account; playback readiness belongs to this page.
    // Reloads, language changes and reconnects must not turn an enabled preference off.
    useEffect(() => {
        soundMuted.current = isSoundMuted(authUser?.id);
        setSoundEnabled(!soundMuted.current);
        setIsAudioBlocked(false);
        return () => {
            ++audioRevision.current;
            audioRef.current?.pause();
            audioRef.current = null;
        };
    }, [authUser?.id]);

    const markAsRead = async (id: string) => {
        const account = accountRef.current;
        try {
            await api.patch(`/notifications/${id}/mark-read`);
            if (accountRef.current !== account) return;
            ++countRevision.current;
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
        const account = accountRef.current;
        try {
            await api.patch('/notifications/mark-all-read');
            if (accountRef.current !== account) return;
            ++countRevision.current;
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

    const liveCallbacks = useRef({ fetchNotifications, fetchUnreadCount, invalidateCache, playNotificationSound, t });
    liveCallbacks.current = { fetchNotifications, fetchUnreadCount, invalidateCache, playNotificationSound, t };
    const filterKey = JSON.stringify(memoizedFilters);
    useEffect(() => {
        setNotifications([]); setUnreadCount(0); setIsLoading(false);
        const userId = authUser?.id;
        if (!userId) return;
        let alive = true;
        let running = false;
        let again = false;
        let initialized = false;
        let watermark = 0;
        const known = new Set<string>();
        let timer: ReturnType<typeof setTimeout> | undefined;
        const refresh = async () => {
            if (!alive || accountRef.current !== userId || document.visibilityState !== 'visible') return;
            if (running) { again = true; return; }
            running = true;
            try {
                const callbacks = liveCallbacks.current;
                const rows = await callbacks.fetchNotifications(1, false, filtersRef.current, true);
                if (!alive || accountRef.current !== userId || !rows) return;
                const fresh = initialized ? rows.filter(row => !known.has(row.id) && new Date(row.createdAt).getTime() >= watermark) : [];
                watermark = Math.max(watermark, ...rows.map(row => new Date(row.createdAt).getTime()).filter(Number.isFinite));
                initialized = true;
                for (const row of rows) known.add(row.id);
                while (known.size > 500) known.delete(known.values().next().value!);
                let audible = false;
                let orderSound = false;
                for (const row of fresh) {
                    if (!alive || accountRef.current !== userId || !(await claimNotificationAlert(userId, row.id)) || !alive || accountRef.current !== userId) continue;
                    const title = i18n.language.startsWith('ar') ? row.titleAr || row.title : row.title;
                    toast(title || callbacks.t('common:notifications'));
                    audible = true; orderSound ||= row.type === 'order';
                    if (row.type === 'order') notifyOrdersChanged();
                }
                if (audible && alive) void callbacks.playNotificationSound(orderSound ? '/notification_sound_order.mp3' : '/notification_sound.mp3');
            } finally {
                running = false;
                if (again && alive) { again = false; schedule(); }
            }
        };
        const schedule = () => {
            if (timer || !alive) return;
            timer = setTimeout(() => { timer = undefined; void refresh(); }, 200);
        };
        const synchronize = () => {
            if (!alive || accountRef.current !== userId) return;
            liveCallbacks.current.invalidateCache(['notifications', 'orders', 'order-status-counts']);
            notifyOrdersChanged(); schedule();
        };
        void refresh();
        const stopEvents = observeDashboardEvents(event => {
            if (event.kind.startsWith('order.')) {
                liveCallbacks.current.invalidateCache(['orders', 'order-status-counts']); notifyOrdersChanged();
            } else {
                liveCallbacks.current.invalidateCache('notifications'); schedule();
            }
        }, synchronize);
        const stopPush = observeDashboardPush({ id: userId, locale: i18n.language.startsWith('ar') ? 'ar' : 'en' }, () => {
            synchronize();
        }, path => navigate(path), setBrowserPushState);
        return () => {
            alive = false; ++inboxRevision.current; ++countRevision.current;
            stopEvents(); stopPush(); if (timer) clearTimeout(timer);
        };
    }, [authUser?.id, filterKey, i18n.language, navigate]);

    const disableBrowserPush = async () => {
        if (authUser?.id) await stopDashboardPush(authUser.id, true);
    };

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
                browserPushState,
                enableBrowserPush: enableDashboardPush,
                disableBrowserPush,
                isAudioBlocked,
                soundEnabled,
                enableNotificationSound,
                disableNotificationSound,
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
