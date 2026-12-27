import React, { useEffect, useRef, useState } from 'react';
import { Outlet, useNavigate, Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    House,
    Bell,
    PackageOpen,
    ReceiptText,
    UsersRound,
    Settings2,
    LogOut,
    Menu,
    PanelLeftOpen,
    PanelLeftClose,
    X,
    Store,
    Building2,
    MapPinned,
    BriefcaseBusiness,
    Shapes,
    Bike,
    Route,
    LucideIcon,
    ShieldCheck,
    ListPlus,
    ChartNoAxesCombined,
    Wallet,
    WalletCards,
    ChartColumnIncreasing,
    Tag,
    MessagesSquare,
    Crown,
    BadgeCheck,
    CircleCheck,
    Ticket,
} from 'lucide-react';
import clsx from 'clsx';
import BrandLogo from '../components/common/BrandLogo';
import StoreAvatar from '../components/common/StoreAvatar';
import MobileBottomNav, {
    type MobileNavItem,
} from '../components/common/MobileBottomNav';
import LanguageSwitcher from '../components/common/LanguageSwitcher';
import ThemeToggle from '../components/common/ThemeToggle';
import DashboardSearch from '../components/common/DashboardSearch';
import { UserRole } from '../types/user-role';
import { useLanguage } from '../contexts/LanguageContext';
import { NotificationBadge } from '../features/notification/components/NotificationBadge';
import { NotificationList } from '../features/notification/components/NotificationList';
import { useAuth } from '../contexts/AuthContext';
import { Permissions } from '../types/permissions';
import { AdminPermissions } from '../types/admin-permissions';
import { useSubscription } from '../hooks/useSubscription';
import { PlanFeature } from '../types/plan-feature';
import StorePlanBadge from '../features/subscriptions/components/StorePlanBadge';
import { isStorePlan } from '../features/subscriptions/plan-tier';

interface SidebarItemProps {
    to: string;
    icon: LucideIcon;
    label: string;
    collapsed: boolean;
    replace?: boolean;
    end?: boolean;
    isPremium?: boolean;
}

const SidebarItem: React.FC<SidebarItemProps> = ({
    to,
    icon: Icon,
    label,
    collapsed,
    replace,
    end,
    isPremium,
}) => {
    const { isRTL } = useLanguage();
    const location = useLocation();

    const isActive = (() => {
        if (end) return location.pathname === to;
        if (to === '/' && location.pathname !== '/') return false;

        if (to === '/orders') {
            const separateOrderPages = ['/orders/batch-assign', '/orders/settlement', '/orders/dispatch'];
            const isOrderRoute = location.pathname === to || location.pathname.startsWith(to + '/');
            const isSeparatePage = separateOrderPages.some(path =>
                location.pathname === path || location.pathname.startsWith(path + '/'),
            );
            return isOrderRoute && !isSeparatePage;
        }

        // special cases for stores and drivers overlapping with their /verification paths
        if (to === '/stores') {
            return (
                location.pathname === '/stores' ||
                (location.pathname.startsWith('/stores/') &&
                    !location.pathname.startsWith('/stores/verification'))
            );
        }
        if (to === '/drivers') {
            return (
                location.pathname === '/drivers' ||
                (location.pathname.startsWith('/drivers/') &&
                    !location.pathname.startsWith('/drivers/verification'))
            );
        }

        return (
            location.pathname === to || location.pathname.startsWith(to + '/')
        );
    })();

    return (
        <Link
            to={to}
            replace={replace}
            aria-current={isActive ? 'page' : undefined}
            aria-label={label}
            title={label}
            className={clsx(
                'dashboard-nav-item flex items-center transition-colors duration-200 group relative',
                'gap-3 px-3 py-2.5',
                isActive ? 'dashboard-nav-active' : 'dashboard-nav-inactive',
            )}
        >
            <span className="dashboard-nav-icon">
                <Icon size={20} />
            </span>
            <span className="dashboard-nav-label">{label}</span>
            {isPremium && (
                <span className="dashboard-nav-premium">
                    <Crown size={13} />
                </span>
            )}
        </Link>
    );
};

interface LockedSidebarItemProps {
    icon: LucideIcon;
    label: string;
    collapsed: boolean;
}

const LockedSidebarItem: React.FC<LockedSidebarItemProps> = ({
    icon: Icon,
    label,
    collapsed,
}) => {
    const { isRTL } = useLanguage();
    const navigate = useNavigate();

    return (
        <button
            onClick={() => navigate('/subscription')}
            aria-label={label}
            title={label}
            className={clsx(
                'dashboard-nav-item dashboard-nav-locked w-full',
                'gap-3 px-3 py-2.5',
                'text-slate-400 dark:text-slate-500 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800',
            )}
        >
            <span className="dashboard-nav-icon">
                <Icon size={20} />
            </span>
            <span className="dashboard-nav-label">{label}</span>
            <span className="dashboard-nav-premium">
                <Crown size={13} />
            </span>
        </button>
    );
};

interface SidebarHeaderProps {
    label: string;
    collapsed: boolean;
}

const SidebarHeader: React.FC<SidebarHeaderProps> = ({ label }) => (
    <div className="dashboard-nav-heading">{label}</div>
);

const DashboardLayout: React.FC = () => {
    const [collapsed, setCollapsed] = useState(false);
    const navigationRef = useRef<HTMLElement>(null);
    const sidebarRef = useRef<HTMLElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(
        () => window.matchMedia('(max-width: 1023px)').matches,
    );
    const logoutDialog = useRef<HTMLDialogElement>(null);
    const [loggingOut, setLoggingOut] = useState(false);
    const navigate = useNavigate();
    const { t } = useTranslation([
        'common',
        'subscriptions',
        'dashboard',
        'analytics',
    ]);
    const { isRTL } = useLanguage();
    const { user, logout, hasPermission, hasAdminPermission } = useAuth(); // Use AuthContext
    const { hasFeature, usage } = useSubscription();

    useEffect(() => {
        const navigation = navigationRef.current;
        if (!navigation) return;
        let hideScrollbar: number | undefined;
        const onScroll = () => {
            navigation.dataset.scrolling = 'true';
            window.clearTimeout(hideScrollbar);
            hideScrollbar = window.setTimeout(() => {
                delete navigation.dataset.scrolling;
            }, 1000);
        };
        navigation.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            navigation.removeEventListener('scroll', onScroll);
            window.clearTimeout(hideScrollbar);
            delete navigation.dataset.scrolling;
        };
    }, []);

    useEffect(() => {
        setMobileOpen(false);
        document.getElementById('main-content')?.scrollTo({ top: 0 });
    }, [location.pathname]);
    useEffect(() => {
        const media = window.matchMedia('(max-width: 1023px)');
        const update = () => {
            setIsMobile(media.matches);
            if (!media.matches) setMobileOpen(false);
        };
        media.addEventListener('change', update);
        return () => media.removeEventListener('change', update);
    }, []);

    useEffect(() => {
        if (sidebarRef.current)
            sidebarRef.current.inert = isMobile && !mobileOpen;
        if (!isMobile || !mobileOpen) return;
        const previousFocus = document.activeElement as HTMLElement | null;
        const sidebar = sidebarRef.current;
        const content = contentRef.current;
        if (content) content.inert = true;
        sidebar
            ?.querySelector<HTMLButtonElement>('.dashboard-sidebar-toggle')
            ?.focus({ preventScroll: true });
        const onKeyDown = (event: KeyboardEvent) => {
            if (
                event.target instanceof Element &&
                event.target.closest('dialog[open]')
            )
                return;
            if (event.key === 'Escape') {
                event.preventDefault();
                setMobileOpen(false);
            }
            if (event.key !== 'Tab') return;
            const controls = Array.from(
                sidebar?.querySelectorAll<HTMLElement>(
                    'a[href], button:not(:disabled), [tabindex="0"]',
                ) || [],
            ).filter((element) => element.getClientRects().length > 0);
            const first = controls[0];
            const last = controls[controls.length - 1];
            if (
                event.shiftKey &&
                (document.activeElement === first ||
                    !sidebar?.contains(document.activeElement))
            ) {
                event.preventDefault();
                last?.focus();
            } else if (
                !event.shiftKey &&
                (document.activeElement === last ||
                    !sidebar?.contains(document.activeElement))
            ) {
                event.preventDefault();
                first?.focus();
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            if (content) content.inert = false;
            previousFocus?.focus({ preventScroll: true });
        };
    }, [isMobile, mobileOpen]);

    const openMobileMenu = () => {
        setCollapsed(false);
        setMobileOpen(true);
    };
    const isAdmin =
        user?.role === UserRole.SUPER_ADMIN || user?.role === UserRole.ADMIN;
    const storePlan = user?.subscription?.plan;
    const showStorePlan = !!user?.store &&
        (user.role === UserRole.STORE_OWNER || user.role === UserRole.EMPLOYEE) &&
        isStorePlan(storePlan);
    const storeName = (isRTL
        ? user?.store?.nameAr || user?.store?.name
        : user?.store?.name || user?.store?.nameAr) || t('adminConsole');
    const storeIdentity = (
        <>
            {!isAdmin && user?.store && (
                <StoreAvatar name={storeName} logo={user.store.logo} verified={user.store.isVerified} />
            )}
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100" title={isAdmin ? t('adminConsole') : storeName}>
                {isAdmin ? t('adminConsole') : storeName}
            </p>
        </>
    );
    const mobileItems: MobileNavItem[] = [];
    if (!isAdmin || hasAdminPermission(AdminPermissions.ANALYTICS_VIEW)) {
        mobileItems.push({
            to: '/',
            icon: House,
            label: t('dashboard:workspace.home'),
        });
    }
    if (isAdmin) {
        if (hasAdminPermission(AdminPermissions.STORES_VIEW))
            mobileItems.push({
                to: '/stores',
                icon: Store,
                label: t('stores'),
            });
        if (hasAdminPermission(AdminPermissions.USERS_VIEW))
            mobileItems.push({
                to: '/users',
                icon: UsersRound,
                label: t('users'),
            });
    } else {
        if (
            hasPermission(Permissions.ORDERS_VIEW) ||
            hasPermission(Permissions.ORDERS_UPDATE)
        )
            mobileItems.push({
                to: '/orders',
                icon: ReceiptText,
                label: t('orders'),
            });
        if (
            hasPermission(Permissions.PRODUCTS_CREATE) ||
            hasPermission(Permissions.PRODUCTS_UPDATE) ||
            user?.role === UserRole.EMPLOYEE
        )
            mobileItems.push({
                to: '/products',
                icon: PackageOpen,
                label: t('products'),
            });
    }

    const handleLogout = () => {
        setMobileOpen(false);
        logoutDialog.current?.showModal();
    };

    const confirmLogout = async () => {
        setLoggingOut(true);
        try {
            await logout();
            logoutDialog.current?.close();
            navigate('/login');
        } finally {
            setLoggingOut(false);
        }
    };

    const getRoleLabel = () => {
        if (!user) return '';

        // Show the custom employee role name if it exists (e.g., "AAAA", "Manager", etc.)
        if (user.employeeRole?.name) {
            return user.employeeRole.name;
        }

        // Fallback to translated role names
        if (user.role === UserRole.SUPER_ADMIN) return t('super_admin');
        if (user.role === UserRole.ADMIN) return t('admin');
        if (user.role === UserRole.STORE_OWNER) return t('store_owner');
        if (user.role === UserRole.CUSTOMER) return t('customer');
        if (user.role === UserRole.EMPLOYEE) return t('employee');

        return user.role;
    };

    return (
        <div
            dir={isRTL ? 'rtl' : 'ltr'}
            className={clsx(
                'dashboard-shell flex h-dvh overflow-hidden bg-slate-50 relative print:h-auto print:overflow-visible',
            )}
        >
            <a href="#main-content" className="dashboard-skip-link">
                {t('dashboard:workspace.skipContent')}
            </a>
            {/* Mobile Overlay */}
            <div
                aria-hidden="true"
                data-open={mobileOpen}
                className="dashboard-sidebar-backdrop fixed inset-0 z-40 lg:hidden print:hidden"
                onClick={() => setMobileOpen(false)}
            />

            {/* Sidebar */}
            <aside
                ref={sidebarRef}
                id="dashboard-sidebar"
                role={isMobile && mobileOpen ? 'dialog' : undefined}
                aria-modal={isMobile && mobileOpen ? true : undefined}
                aria-label={t('dashboard:workspace.mainNavigation')}
                aria-hidden={isMobile && !mobileOpen ? true : undefined}
                onClickCapture={(event) => {
                    if (
                        isMobile &&
                        (event.target as HTMLElement).closest('a[href]')
                    )
                        setMobileOpen(false);
                }}
                data-collapsed={collapsed}
                className={clsx(
                    'dashboard-sidebar fixed inset-y-0 z-50 flex flex-col print:hidden',
                    isRTL ? 'right-0 border-l' : 'left-0 border-r',
                    collapsed ? 'w-64 lg:w-20' : 'w-64',
                    mobileOpen
                        ? 'translate-x-0'
                        : isRTL
                          ? 'translate-x-full lg:translate-x-0'
                          : '-translate-x-full lg:translate-x-0',
                )}
            >
                <div
                    className={clsx(
                        'dashboard-sidebar-brand',
                        collapsed && 'is-collapsed',
                    )}
                >
                    <Link
                        to="/"
                        replace
                        aria-label={isRTL ? 'فضلوس' : 'Fadlos'}
                        className="flex items-center gap-2.5 min-w-0"
                    >
                        <BrandLogo inverse />
                    </Link>
                    <button
                        type="button"
                        className="dashboard-sidebar-toggle"
                        aria-label={t(
                            mobileOpen
                                ? 'dashboard:workspace.closeMenu'
                                : collapsed
                                  ? 'dashboard:workspace.expandSidebar'
                                  : 'dashboard:workspace.collapseSidebar',
                        )}
                        aria-expanded={!collapsed}
                        onClick={() =>
                            mobileOpen
                                ? setMobileOpen(false)
                                : setCollapsed(!collapsed)
                        }
                    >
                        {mobileOpen ? (
                            <X size={18} />
                        ) : collapsed ? (
                            <PanelLeftOpen
                                size={16}
                                className={isRTL ? 'rotate-180' : ''}
                            />
                        ) : (
                            <PanelLeftClose
                                size={16}
                                className={isRTL ? 'rotate-180' : ''}
                            />
                        )}
                    </button>
                </div>

                <nav
                    ref={navigationRef}
                    aria-label={t('dashboard:workspace.mainNavigation')}
                    className="dashboard-sidebar-nav flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4 space-y-1 custom-scrollbar"
                >
                    {/* Admin Links */}
                    {(user?.role === UserRole.SUPER_ADMIN ||
                        user?.role === UserRole.ADMIN) && (
                        <>
                            {/* System Data Section */}
                            {(hasAdminPermission(
                                AdminPermissions.ANALYTICS_VIEW,
                            ) ||
                                hasAdminPermission(
                                    AdminPermissions.USERS_VIEW,
                                ) ||
                                hasAdminPermission(
                                    AdminPermissions.STORES_VIEW,
                                )) && (
                                <>
                                    <SidebarHeader
                                        label={t('System Data')}
                                        collapsed={collapsed}
                                    />
                                    {hasAdminPermission(
                                        AdminPermissions.ANALYTICS_VIEW,
                                    ) && (
                                        <>
                                            <SidebarItem
                                                to="/"
                                                icon={House}
                                                label={t('dashboard')}
                                                collapsed={collapsed}
                                                replace={true}
                                            />
                                            <SidebarItem
                                                to="/admin-analytics"
                                                icon={ChartColumnIncreasing}
                                                label={t(
                                                    'dashboard:adminAnalytics',
                                                    {
                                                        defaultValue:
                                                            'Analytics',
                                                    },
                                                )}
                                                collapsed={collapsed}
                                            />
                                        </>
                                    )}
                                    {hasAdminPermission(
                                        AdminPermissions.USERS_VIEW,
                                    ) && (
                                        <SidebarItem
                                            to="/users"
                                            icon={UsersRound}
                                            label={t('users')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {hasAdminPermission(
                                        AdminPermissions.STORES_VIEW,
                                    ) && (
                                        <SidebarItem
                                            to="/stores"
                                            icon={Store}
                                            label={t('stores')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                </>
                            )}

                            {/* Verification Section */}
                            {(hasAdminPermission(
                                AdminPermissions.STORE_VERIFICATION_VIEW,
                            ) ||
                                hasAdminPermission(
                                    AdminPermissions.DRIVER_VERIFICATION_VIEW,
                                )) && (
                                <>
                                    <SidebarHeader
                                        label={t('Verification Requests')}
                                        collapsed={collapsed}
                                    />
                                    {hasAdminPermission(
                                        AdminPermissions.STORE_VERIFICATION_VIEW,
                                    ) && (
                                        <SidebarItem
                                            to="/stores/verification"
                                            icon={BadgeCheck}
                                            label={t(
                                                'storeVerification',
                                                'Store Verification',
                                            )}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {hasAdminPermission(
                                        AdminPermissions.DRIVER_VERIFICATION_VIEW,
                                    ) && (
                                        <SidebarItem
                                            to="/drivers/verification"
                                            icon={ShieldCheck}
                                            label={t(
                                                'driverVerification',
                                                'Driver Verification',
                                            )}
                                            collapsed={collapsed}
                                        />
                                    )}
                                </>
                            )}

                            {/* Content Section */}
                            {hasAdminPermission(
                                AdminPermissions.REPORTED_REVIEWS_VIEW,
                            ) && (
                                <>
                                    <SidebarHeader
                                        label={t('Content Moderation')}
                                        collapsed={collapsed}
                                    />
                                    <SidebarItem
                                        to="/reported-reviews"
                                        icon={ShieldCheck}
                                        label={t('reportedReviews')}
                                        collapsed={collapsed}
                                    />
                                </>
                            )}

                            {/* Global Content Management */}
                            {(hasAdminPermission(
                                AdminPermissions.GLOBAL_PRODUCTS_VIEW,
                            ) ||
                                hasAdminPermission(
                                    AdminPermissions.GLOBAL_CATEGORIES_VIEW,
                                ) ||
                                hasAdminPermission(
                                    AdminPermissions.GLOBAL_ADDONS_VIEW,
                                )) && (
                                <>
                                    <SidebarHeader
                                        label={t('dashboard:globalContent', {
                                            defaultValue: 'Store Content',
                                        })}
                                        collapsed={collapsed}
                                    />
                                    {hasAdminPermission(
                                        AdminPermissions.GLOBAL_PRODUCTS_VIEW,
                                    ) && (
                                        <SidebarItem
                                            to="/global-products"
                                            icon={PackageOpen}
                                            label={t('products')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {hasAdminPermission(
                                        AdminPermissions.GLOBAL_CATEGORIES_VIEW,
                                    ) && (
                                        <SidebarItem
                                            to="/global-categories"
                                            icon={Shapes}
                                            label={t('categories')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {hasAdminPermission(
                                        AdminPermissions.GLOBAL_ADDONS_VIEW,
                                    ) && (
                                        <SidebarItem
                                            to="/global-addons"
                                            icon={ListPlus}
                                            label={t('addons')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                </>
                            )}

                            {/* Team Section */}
                            {(hasAdminPermission(
                                AdminPermissions.ADMIN_EMPLOYEES_VIEW,
                            ) ||
                                hasAdminPermission(
                                    AdminPermissions.ADMIN_ROLES_MANAGE,
                                )) && (
                                <>
                                    <SidebarHeader
                                        label={t('Admin Team')}
                                        collapsed={collapsed}
                                    />
                                    {hasAdminPermission(
                                        AdminPermissions.ADMIN_EMPLOYEES_VIEW,
                                    ) && (
                                        <SidebarItem
                                            to="/admin-employees"
                                            icon={UsersRound}
                                            label={t('adminEmployees', {
                                                defaultValue: 'Admin Employees',
                                            })}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {hasAdminPermission(
                                        AdminPermissions.ADMIN_ROLES_MANAGE,
                                    ) && (
                                        <SidebarItem
                                            to="/admin-roles"
                                            icon={ShieldCheck}
                                            label={t('adminRoles', {
                                                defaultValue: 'Admin Roles',
                                            })}
                                            collapsed={collapsed}
                                        />
                                    )}
                                </>
                            )}

                            {/* Geography Section */}
                            {(hasAdminPermission(
                                AdminPermissions.CITIES_VIEW,
                            ) ||
                                hasAdminPermission(
                                    AdminPermissions.TOWNS_VIEW,
                                )) && (
                                <>
                                    <SidebarHeader
                                        label={t('Geography')}
                                        collapsed={collapsed}
                                    />
                                    {hasAdminPermission(
                                        AdminPermissions.CITIES_VIEW,
                                    ) && (
                                        <SidebarItem
                                            to="/cities"
                                            icon={Building2}
                                            label={t('cities')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {hasAdminPermission(
                                        AdminPermissions.TOWNS_VIEW,
                                    ) && (
                                        <SidebarItem
                                            to="/towns"
                                            icon={MapPinned}
                                            label={t('towns')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                </>
                            )}

                            {/* Configuration Section */}
                            {(user?.role === UserRole.SUPER_ADMIN ||
                                hasAdminPermission(
                                    AdminPermissions.BUSINESS_TYPES_VIEW,
                                ) ||
                                hasAdminPermission(
                                    AdminPermissions.BUSINESS_CATEGORIES_VIEW,
                                ) ||
                                hasAdminPermission(
                                    AdminPermissions.PLANS_VIEW,
                                ) ||
                                hasAdminPermission(
                                    AdminPermissions.ANALYTICS_VIEW,
                                )) && (
                                <>
                                    <SidebarHeader
                                        label={t('System Configuration')}
                                        collapsed={collapsed}
                                    />
                                    {hasAdminPermission(
                                        AdminPermissions.BUSINESS_TYPES_VIEW,
                                    ) && (
                                        <SidebarItem
                                            to="/business-types"
                                            icon={BriefcaseBusiness}
                                            label={t('businessTypes')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {hasAdminPermission(
                                        AdminPermissions.BUSINESS_CATEGORIES_VIEW,
                                    ) && (
                                        <SidebarItem
                                            to="/business-categories"
                                            icon={Shapes}
                                            label={t('businessCategories')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {user?.role === UserRole.SUPER_ADMIN && (
                                        <SidebarItem
                                            to="/plans-management"
                                            icon={WalletCards}
                                            label={t(
                                                'plansManagement',
                                                'Plans Management',
                                            )}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {user?.role === UserRole.SUPER_ADMIN && (
                                        <SidebarItem
                                            to="/subscription-codes"
                                            icon={Ticket}
                                            label={t(
                                                'subscriptionCodes',
                                                'Subscription Codes',
                                            )}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {(user?.role === UserRole.SUPER_ADMIN ||
                                        hasAdminPermission(
                                            AdminPermissions.ANALYTICS_VIEW,
                                        )) && (
                                        <SidebarItem
                                            to="/billing-transactions"
                                            icon={WalletCards}
                                            label={t('billingTransactions')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                </>
                            )}
                        </>
                    )}

                    {/* Store Management Sections */}
                    {(user?.role === UserRole.STORE_OWNER ||
                        user?.role === UserRole.EMPLOYEE) && (
                        <>
                            <SidebarItem
                                to="/"
                                icon={House}
                                label={t('dashboard')}
                                collapsed={collapsed}
                                replace={true}
                            />

                            {/* Analytics - Role-aware feature gating */}
                            {user?.role === UserRole.STORE_OWNER ? (
                                hasFeature(PlanFeature.ADVANCED_ANALYTICS) ||
                                usage?.plan?.toLowerCase() === 'premium' ||
                                usage?.plan?.toLowerCase() === 'pro' ? (
                                    hasPermission(
                                        Permissions.ANALYTICS_VIEW,
                                    ) && (
                                        <SidebarItem
                                            to="/analytics"
                                            icon={ChartNoAxesCombined}
                                            label={t('analytics')}
                                            collapsed={collapsed}
                                        />
                                    )
                                ) : (
                                    <LockedSidebarItem
                                        icon={ChartNoAxesCombined}
                                        label={t('analytics')}
                                        collapsed={collapsed}
                                    />
                                )
                            ) : (
                                (hasFeature(PlanFeature.ADVANCED_ANALYTICS) ||
                                    usage?.plan?.toLowerCase() === 'premium' ||
                                    usage?.plan?.toLowerCase() === 'pro') &&
                                hasPermission(Permissions.ANALYTICS_VIEW) && (
                                    <SidebarItem
                                        to="/analytics"
                                        icon={ChartNoAxesCombined}
                                        label={t('analytics')}
                                        collapsed={collapsed}
                                    />
                                )
                            )}

                            {(hasPermission(Permissions.PRODUCTS_CREATE) ||
                                hasPermission(Permissions.PRODUCTS_UPDATE) ||
                                hasPermission(Permissions.CATEGORIES_CREATE) ||
                                hasPermission(Permissions.CATEGORIES_UPDATE) ||
                                hasPermission(Permissions.ADDONS_VIEW) ||
                                hasPermission(Permissions.ADDONS_CREATE) ||
                                hasPermission(Permissions.ORDERS_VIEW) ||
                                hasPermission(Permissions.ORDERS_UPDATE) ||
                                hasPermission(
                                    Permissions.CASH_SETTLEMENT_READ,
                                ) ||
                                user?.role === UserRole.EMPLOYEE) && (
                                <>
                                    <SidebarHeader
                                        label={t('management')}
                                        collapsed={collapsed}
                                    />
                                    {(hasPermission(
                                        Permissions.PRODUCTS_CREATE,
                                    ) ||
                                        hasPermission(
                                            Permissions.PRODUCTS_UPDATE,
                                        ) ||
                                        user?.role === UserRole.EMPLOYEE) && (
                                        <SidebarItem
                                            to="/products"
                                            icon={PackageOpen}
                                            label={t('products')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {(hasPermission(
                                        Permissions.CATEGORIES_CREATE,
                                    ) ||
                                        hasPermission(
                                            Permissions.CATEGORIES_UPDATE,
                                        ) ||
                                        user?.role === UserRole.EMPLOYEE) && (
                                        <SidebarItem
                                            to="/categories"
                                            icon={Shapes}
                                            label={t('categories')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {hasPermission(Permissions.ADDONS_VIEW) && (
                                        <SidebarItem
                                            to="/addons"
                                            icon={ListPlus}
                                            label={t('addons')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {(hasPermission(Permissions.ORDERS_VIEW) ||
                                        hasPermission(
                                            Permissions.ORDERS_UPDATE,
                                        )) && (
                                        <SidebarItem
                                            to="/orders"
                                            icon={ReceiptText}
                                            label={t('orders')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {hasPermission(
                                        Permissions.ORDERS_ASSIGN_DRIVER,
                                    ) && (
                                        <SidebarItem
                                            to="/orders/dispatch"
                                            icon={Route}
                                            label={t('orders:dispatch.title')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {hasPermission(Permissions.ORDERS_ASSIGN_DRIVER) && (
                                        <SidebarItem
                                            to="/orders/batch-assign"
                                            icon={Bike}
                                            label={t('orders:batchAssign')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {hasPermission(
                                        Permissions.CASH_SETTLEMENT_READ,
                                    ) && (
                                        <SidebarItem
                                            to="/orders/settlement"
                                            icon={Wallet}
                                            label={t(
                                                'settlements',
                                                'Cash Settlement',
                                            )}
                                            collapsed={collapsed}
                                        />
                                    )}
                                </>
                            )}
                            {(hasPermission(Permissions.PROMO_CODES_VIEW) ||
                                hasPermission(Permissions.PROMO_CODES_CREATE) ||
                                hasPermission(Permissions.PROMO_CODES_UPDATE) ||
                                (user?.role === UserRole.STORE_OWNER
                                    ? hasPermission(Permissions.STORE_VIEW)
                                    : hasPermission(
                                          Permissions.CLIENTS_VIEW,
                                      )) ||
                                hasPermission(Permissions.CLIENTS_VIEW) ||
                                hasPermission(Permissions.FOLLOWERS_VIEW)) && (
                                <>
                                    <SidebarHeader
                                        label={t('marketingAndCustomers')}
                                        collapsed={collapsed}
                                    />

                                    {/* Reviews - Role-aware */}
                                    {user?.role === UserRole.STORE_OWNER ? (
                                        hasFeature(
                                            PlanFeature.REVIEWS_MANAGEMENT,
                                        ) ? (
                                            hasPermission(
                                                Permissions.STORE_VIEW,
                                            ) && (
                                                <SidebarItem
                                                    to="/reviews"
                                                    icon={MessagesSquare}
                                                    label={t('feedback')}
                                                    collapsed={collapsed}
                                                />
                                            )
                                        ) : (
                                            <LockedSidebarItem
                                                icon={MessagesSquare}
                                                label={t('feedback')}
                                                collapsed={collapsed}
                                            />
                                        )
                                    ) : (
                                        hasFeature(
                                            PlanFeature.REVIEWS_MANAGEMENT,
                                        ) &&
                                        hasPermission(
                                            Permissions.CLIENTS_VIEW,
                                        ) && (
                                            <SidebarItem
                                                to="/reviews"
                                                icon={MessagesSquare}
                                                label={t('feedback')}
                                                collapsed={collapsed}
                                            />
                                        )
                                    )}

                                    {/* PromoCodes - Role-aware */}
                                    {user?.role === UserRole.STORE_OWNER ? (
                                        hasFeature(PlanFeature.PROMOCODES) ? (
                                            (hasPermission(
                                                Permissions.PROMO_CODES_VIEW,
                                            ) ||
                                                hasPermission(
                                                    Permissions.PROMO_CODES_CREATE,
                                                ) ||
                                                hasPermission(
                                                    Permissions.PROMO_CODES_UPDATE,
                                                )) && (
                                                <SidebarItem
                                                    to="/promocodes"
                                                    icon={Tag}
                                                    label={t('promoCodes')}
                                                    collapsed={collapsed}
                                                />
                                            )
                                        ) : (
                                            <LockedSidebarItem
                                                icon={Tag}
                                                label={t('promoCodes')}
                                                collapsed={collapsed}
                                            />
                                        )
                                    ) : (
                                        hasFeature(PlanFeature.PROMOCODES) &&
                                        (hasPermission(
                                            Permissions.PROMO_CODES_VIEW,
                                        ) ||
                                            hasPermission(
                                                Permissions.PROMO_CODES_CREATE,
                                            ) ||
                                            hasPermission(
                                                Permissions.PROMO_CODES_UPDATE,
                                            )) && (
                                            <SidebarItem
                                                to="/promocodes"
                                                icon={Tag}
                                                label={t('promoCodes')}
                                                collapsed={collapsed}
                                            />
                                        )
                                    )}

                                    {/* Clients - Role-aware */}
                                    {user?.role === UserRole.STORE_OWNER ? (
                                        <>
                                            {hasFeature(
                                                PlanFeature.STORE_CLIENTS_MANAGEMENT,
                                            ) ? (
                                                hasPermission(
                                                    Permissions.CLIENTS_VIEW,
                                                ) && (
                                                    <SidebarItem
                                                        to="/clients"
                                                        icon={UsersRound}
                                                        label={t('clients')}
                                                        collapsed={collapsed}
                                                    />
                                                )
                                            ) : (
                                                <LockedSidebarItem
                                                    icon={UsersRound}
                                                    label={t('clients')}
                                                    collapsed={collapsed}
                                                />
                                            )}
                                            {hasFeature(
                                                PlanFeature.STORE_FOLLOWERS_MANAGEMENT,
                                            ) ? (
                                                hasPermission(
                                                    Permissions.CLIENTS_VIEW,
                                                ) && (
                                                    <SidebarItem
                                                        to="/followers"
                                                        icon={UsersRound}
                                                        label={t('followers')}
                                                        collapsed={collapsed}
                                                    />
                                                )
                                            ) : (
                                                <LockedSidebarItem
                                                    icon={UsersRound}
                                                    label={t('followers')}
                                                    collapsed={collapsed}
                                                />
                                            )}
                                        </>
                                    ) : (
                                        hasPermission(
                                            Permissions.CLIENTS_VIEW,
                                        ) && (
                                            <>
                                                {hasFeature(
                                                    PlanFeature.STORE_CLIENTS_MANAGEMENT,
                                                ) && (
                                                    <SidebarItem
                                                        to="/clients"
                                                        icon={UsersRound}
                                                        label={t('clients')}
                                                        collapsed={collapsed}
                                                    />
                                                )}
                                                {hasFeature(
                                                    PlanFeature.STORE_FOLLOWERS_MANAGEMENT,
                                                ) && (
                                                    <SidebarItem
                                                        to="/followers"
                                                        icon={UsersRound}
                                                        label={t('followers')}
                                                        collapsed={collapsed}
                                                    />
                                                )}
                                            </>
                                        )
                                    )}
                                </>
                            )}

                            {(hasPermission(Permissions.EMPLOYEES_VIEW) ||
                                hasPermission(Permissions.ROLES_MANAGE) ||
                                hasPermission(
                                    Permissions.DELIVERY_DRIVERS_VIEW,
                                )) && (
                                <>
                                    <SidebarHeader
                                        label={t('team')}
                                        collapsed={collapsed}
                                    />
                                    {hasPermission(
                                        Permissions.EMPLOYEES_VIEW,
                                    ) && (
                                        <SidebarItem
                                            to="/employees"
                                            icon={UsersRound}
                                            label={t('employees')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {hasPermission(
                                        Permissions.ROLES_MANAGE,
                                    ) && (
                                        <SidebarItem
                                            to="/roles"
                                            icon={ShieldCheck}
                                            label={t('roles')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {hasPermission(
                                        Permissions.DELIVERY_DRIVERS_VIEW,
                                    ) && (
                                        <SidebarItem
                                            to="/delivery-drivers"
                                            icon={Bike}
                                            label={t('deliveryDrivers')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                </>
                            )}

                            {user?.role === UserRole.STORE_OWNER && (
                                <>
                                    <SidebarHeader
                                        label={t('subscriptions:title')}
                                        collapsed={collapsed}
                                    />
                                    <SidebarItem
                                        to="/subscription"
                                        icon={WalletCards}
                                        label={t('subscriptions:currentPlan')}
                                        collapsed={collapsed}
                                    />
                                    <SidebarItem
                                        to="/billing-history"
                                        icon={Wallet}
                                        label={t(
                                            'subscriptions:billingHistory.title',
                                        )}
                                        collapsed={collapsed}
                                    />
                                    <SidebarItem
                                        to="/usage"
                                        icon={ChartColumnIncreasing}
                                        label={t('subscriptions:usage.title')}
                                        collapsed={collapsed}
                                    />
                                </>
                            )}
                        </>
                    )}

                    {user?.role === UserRole.DELIVERY && (
                        <>
                            <SidebarItem
                                to="/delivery-dashboard"
                                icon={Bike}
                                label={t(
                                    'deliveryDashboard',
                                    'Driver Dashboard',
                                )}
                                collapsed={collapsed}
                            />
                        </>
                    )}

                    {/* Store Config Section - Shared by all authorized roles */}
                    {(hasPermission(Permissions.SETTINGS_VIEW) ||
                        hasPermission(Permissions.DELIVERY_AREAS_VIEW) ||
                        user?.role === UserRole.STORE_OWNER ||
                        user?.role === UserRole.SUPER_ADMIN ||
                        user?.role === UserRole.ADMIN) && (
                        <>
                            <SidebarHeader
                                label={t('common:storeSettings')}
                                collapsed={collapsed}
                            />

                            {user?.role !== UserRole.SUPER_ADMIN && (
                                <>
                                    {hasPermission(
                                        Permissions.SETTINGS_VIEW,
                                    ) && (
                                        <SidebarItem
                                            to="/branches"
                                            icon={MapPinned}
                                            label={t('branches')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                    {hasPermission(Permissions.DELIVERY_AREAS_VIEW) && (
                                        <SidebarItem
                                            to="/delivery-areas"
                                            icon={Bike}
                                            label={t('deliveryAreas')}
                                            collapsed={collapsed}
                                        />
                                    )}
                                </>
                            )}
                            {(user?.role === UserRole.STORE_OWNER ||
                                user?.role === UserRole.SUPER_ADMIN ||
                                user?.role === UserRole.ADMIN ||
                                hasPermission(Permissions.ORDERS_VIEW) ||
                                hasPermission(Permissions.ORDERS_UPDATE) ||
                                hasPermission(Permissions.STORE_VIEW) ||
                                hasPermission(Permissions.STORE_UPDATE) ||
                                hasPermission(Permissions.CLIENTS_VIEW) ||
                                hasPermission(Permissions.FOLLOWERS_VIEW) ||
                                hasPermission(Permissions.USERS_UPDATE)) && (
                                <SidebarItem
                                    to="/notifications"
                                    icon={Bell}
                                    label={
                                        t('notifications') || 'Notifications'
                                    }
                                    collapsed={collapsed}
                                />
                            )}
                            {(hasPermission(Permissions.SETTINGS_VIEW) ||
                                user?.role === UserRole.EMPLOYEE ||
                                user?.role === UserRole.SUPER_ADMIN ||
                                user?.role === UserRole.ADMIN) && (
                                <SidebarItem
                                    to="/settings"
                                    icon={Settings2}
                                    label={t('settings')}
                                    collapsed={collapsed}
                                />
                            )}
                        </>
                    )}
                </nav>

                <div className="dashboard-sidebar-footer p-3">
                    <button
                        className={clsx(
                            'dashboard-logout flex items-center gap-3 w-full px-3 py-3 transition-colors duration-200',
                            collapsed && 'justify-center',
                        )}
                        aria-label={t('dashboard:workspace.logout')}
                        title={
                            collapsed
                                ? t('dashboard:workspace.logout')
                                : undefined
                        }
                        onClick={handleLogout}
                    >
                        <LogOut
                            size={20}
                            className={isRTL ? 'rotate-180' : ''}
                        />
                        <span className="dashboard-nav-label">
                            {t('dashboard:workspace.logout')}
                        </span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <div
                ref={contentRef}
                className={clsx(
                    'dashboard-content flex-1 flex flex-col min-w-0 overflow-hidden relative print:overflow-visible print:bg-white print:!m-0 bg-slate-50 dark:bg-slate-950',
                    isRTL
                        ? collapsed
                            ? 'lg:mr-20'
                            : 'lg:mr-64'
                        : collapsed
                          ? 'lg:ml-20'
                          : 'lg:ml-64',
                )}
            >
                <header className="dashboard-topbar flex items-center justify-between shrink-0 relative z-30 print:hidden">
                    <div className="dashboard-topbar-identity flex items-center gap-4">
                        <button
                            className="lg:hidden p-2 -mx-2 text-slate-500 hover:text-primary transition-colors"
                            aria-label={t('dashboard:workspace.openMenu')}
                            aria-expanded={mobileOpen}
                            aria-controls="dashboard-sidebar"
                            aria-haspopup="dialog"
                            onClick={openMobileMenu}
                        >
                            <Menu
                                size={24}
                                className={isRTL ? 'rotate-180' : ''}
                            />
                        </button>
                        <Link to="/" className="dashboard-mobile-brand"><BrandLogo /></Link>
                        {!isAdmin && user?.store && hasPermission(Permissions.STORE_VIEW) ? (
                            <Link
                                to="/store-settings"
                                className="dashboard-topbar-store dashboard-topbar-store-link flex items-center gap-3"
                                aria-current={location.pathname === '/store-settings' ? 'page' : undefined}
                            >
                                {storeIdentity}
                            </Link>
                        ) : (
                            <div className="dashboard-topbar-store flex items-center gap-3">
                                {storeIdentity}
                            </div>
                        )}
                        {!isAdmin && user?.store?.status?.toUpperCase() === 'ACTIVE' && (
                            <span
                                className="dashboard-store-active"
                                role="img"
                                aria-label={t('dashboard:workspace.storeActive')}
                                title={t('dashboard:workspace.storeActive')}
                            >
                                <CircleCheck size={18} aria-hidden="true" />
                            </span>
                        )}
                        {showStorePlan && <StorePlanBadge plan={storePlan!} canManage={user?.role === UserRole.STORE_OWNER} />}
                    </div>
                    <DashboardSearch navigation={navigationRef} />
                    <div className="dashboard-topbar-tools flex items-center gap-3">
                        <LanguageSwitcher />
                        <ThemeToggle />
                        <button
                            type="button"
                            aria-label={t('dashboard:workspace.account')}
                            className={clsx(
                                'flex items-center gap-3 transition-all duration-200',
                                (user?.role === UserRole.STORE_OWNER ||
                                    user?.role === UserRole.EMPLOYEE) &&
                                    'cursor-pointer hover:opacity-80 active:scale-95',
                            )}
                            onClick={() => {
                                navigate('/profile-settings');
                            }}
                        >
                            <div className="dashboard-account-label flex flex-col mx-1 text-start">
                                <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-tight leading-none mb-1">
                                    {user?.name}
                                </span>
                                <span className="text-[0.625rem] font-extrabold text-primary uppercase tracking-[0.2em] leading-none">
                                    {getRoleLabel()}
                                </span>
                            </div>
                            <div className="dashboard-avatar">
                                {user?.profileImage ? (
                                    <img
                                        src={user.profileImage}
                                        alt={user.name}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    user?.username
                                        ?.substring(0, 2)
                                        .toUpperCase() || 'AD'
                                )}
                            </div>
                        </button>
                        {(user?.role === UserRole.SUPER_ADMIN ||
                            user?.role === UserRole.ADMIN ||
                            user?.role === UserRole.STORE_OWNER ||
                            hasPermission(Permissions.ORDERS_VIEW) ||
                            hasPermission(Permissions.ORDERS_UPDATE) ||
                            hasPermission(Permissions.STORE_VIEW) ||
                            hasPermission(Permissions.STORE_UPDATE) ||
                            hasPermission(Permissions.CLIENTS_VIEW) ||
                            hasPermission(Permissions.FOLLOWERS_VIEW) ||
                            hasPermission(Permissions.USERS_UPDATE)) && (
                            <div className="relative">
                                <NotificationBadge />
                                <NotificationList />
                            </div>
                        )}
                    </div>
                </header>

                <main
                    id="main-content"
                    tabIndex={0}
                    className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 relative custom-scrollbar transition-colors print:overflow-visible print:bg-white"
                >
                    <div
                        className={
                            location.pathname === '/'
                                ? undefined
                                : 'workspace-pages'
                        }
                    >
                        <Outlet />
                    </div>
                </main>
                <MobileBottomNav
                    items={mobileItems}
                    menuOpen={mobileOpen}
                    onOpenMenu={openMobileMenu}
                />
            </div>

            <dialog
                ref={logoutDialog}
                className="dashboard-search-dialog dashboard-logout-dialog"
                aria-labelledby="logout-title"
                aria-describedby="logout-description"
            >
                <div className="dashboard-logout-content">
                    <div
                        className="workspace-dialog-symbol is-danger dashboard-logout-symbol"
                        aria-hidden="true"
                    >
                        <LogOut size={24} />
                    </div>
                    <h2 id="logout-title">
                        {t('dashboard:workspace.logoutTitle')}
                    </h2>
                    <p id="logout-description">
                        {t('dashboard:workspace.logoutIntro')}
                    </p>
                    <div className="dashboard-logout-actions">
                        <button
                            type="button"
                            autoFocus
                            className="dashboard-button"
                            onClick={() => logoutDialog.current?.close()}
                            disabled={loggingOut}
                        >
                            {t('dashboard:workspace.cancel')}
                        </button>
                        <button
                            type="button"
                            className="dashboard-button dashboard-button-danger"
                            onClick={confirmLogout}
                            disabled={loggingOut}
                        >
                            {t(
                                loggingOut
                                    ? 'dashboard:workspace.signingOut'
                                    : 'dashboard:workspace.logout',
                            )}
                        </button>
                    </div>
                </div>
            </dialog>
        </div>
    );
};

export default DashboardLayout;
