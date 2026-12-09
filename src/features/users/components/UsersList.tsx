import WorkspaceTableScroll from '../../../components/ui/WorkspaceTableScroll';
import React, { useEffect } from 'react';
import { useRecoilState } from 'recoil';
import {
    Users,
    Search,
    Filter,
    MoreVertical,
    Shield,
    Store,
    User as UserIcon,
    ShoppingBag,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getUsers, toggleUserStatus } from '../api/users.api';
import { toast } from '../../../utils/toast';
import { UserRole } from '../../../types/user-role';
import {
    usersState,
    usersLoadingState,
    usersFiltersState,
    usersPaginationState,
} from '../store/users.store';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useAuth } from '../../../contexts/AuthContext';
import clsx from 'clsx';
import ConfirmationModal from '../../../components/ui/ConfirmationModal';
import { Pagination } from '../../../components/common/Pagination';

const UsersList: React.FC = () => {
    const { t } = useTranslation(['users', 'common']);
    const { isRTL } = useLanguage();
    const { user: currentUser } = useAuth();
    const canManageUsers = currentUser?.role === UserRole.SUPER_ADMIN;
    const StatusControl = canManageUsers ? 'button' : 'span';
    const [users, setUsers] = useRecoilState(usersState);
    const [loading, setLoading] = useRecoilState(usersLoadingState);
    const [filters, setFilters] = useRecoilState(usersFiltersState);
    const [pagination, setPagination] = useRecoilState(usersPaginationState);
    const [searchTerm, setSearchTerm] = React.useState(filters.search);
    const [debouncedSearch, setDebouncedSearch] = React.useState(
        filters.search,
    );
    const [isConfirmingStatus, setIsConfirmingStatus] = React.useState(false);
    const [userToToggle, setUserToToggle] = React.useState<any>(null);
    const [isUpdatingStatus, setIsUpdatingStatus] = React.useState(false);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const params: any = {
                page: pagination.page,
                limit: pagination.limit,
                search: debouncedSearch,
            };

            if (filters.role && filters.role !== 'all') {
                params.role = filters.role;
            }
            if (filters.status) {
                params.isActive = filters.status === 'true';
            }

            const { users, meta } = await getUsers(params);
            setUsers(users);
            setPagination((prev: any) => ({
                ...prev,
                total: meta.total,
                totalPages: meta.totalPages,
            }));
        } catch (error) {
            console.error('Failed to fetch users:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleToggleStatus = (user: any) => {
        if (!canManageUsers) return;
        setUserToToggle(user);
        setIsConfirmingStatus(true);
    };

    const confirmToggleStatus = async () => {
        if (!canManageUsers || !userToToggle) return;

        setIsUpdatingStatus(true);
        try {
            await toggleUserStatus(userToToggle.id, !userToToggle.isActive);
            setUsers((prev) =>
                prev.map((u: any) =>
                    u.id === userToToggle.id
                        ? { ...u, isActive: !userToToggle.isActive }
                        : u,
                ),
            );
            toast.success(t('common:statusUpdated'));
        } catch (error) {
            console.error('Failed to toggle user status:', error);
            toast.error(t('common:errorUpdatingStatus'));
        } finally {
            setIsUpdatingStatus(false);
            setIsConfirmingStatus(false);
            setUserToToggle(null);
        }
    };

    // Debounce effect
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm);
            setFilters((prev) => ({ ...prev, search: searchTerm }));
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm, setFilters]);

    // Reset page when search changes
    useEffect(() => {
        setPagination((prev) => ({ ...prev, page: 1 }));
    }, [debouncedSearch, setPagination]);

    // Fetch on page, role, status, or debounced search change
    useEffect(() => {
        fetchUsers();
    }, [pagination.page, filters.role, filters.status, debouncedSearch]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
    };

    const getRoleBadge = (role: string) => {
        const baseClass =
            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold';
        switch (role) {
            case UserRole.STORE_OWNER:
                return (
                    <span
                        className={`${baseClass} bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300`}
                    >
                        <Store size={12} /> {t('storeOwner')}
                    </span>
                );
            case UserRole.EMPLOYEE:
                return (
                    <span
                        className={`${baseClass} bg-primary/10 text-primary dark:bg-primary dark:text-primary-light`}
                    >
                        <Shield size={12} /> {t('employee')}
                    </span>
                );
            case UserRole.CUSTOMER:
                return (
                    <span
                        className={`${baseClass} bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-500`}
                    >
                        <ShoppingBag size={12} /> {t('customer')}
                    </span>
                );
            case UserRole.DELIVERY:
                return (
                    <span
                        className={`${baseClass} bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300`}
                    >
                        <UserIcon size={12} /> {t('delivery')}
                    </span>
                );
            case UserRole.ADMIN:
                return (
                    <span
                        className={`${baseClass} bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300`}
                    >
                        <Shield size={12} /> {t('admin')}
                    </span>
                );
            default:
                return (
                    <span
                        className={`${baseClass} bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-500`}
                    >
                        <UserIcon size={12} /> {role}
                    </span>
                );
        }
    };

    return (
        <div className="workspace-page list-page-container p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-primary-light rounded-lg animate-float">
                        <Users size={24} className="text-primary" />
                    </div>
                    <h1 className="workspace-page-title text-3xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
                        {t('title')}
                    </h1>
                </div>

                <div className="workspace-directory-filters flex flex-wrap gap-3">
                    <form
                        onSubmit={handleSearch}
                        className="workspace-form relative group"
                    >
                        <Search
                            size={18}
                            className="absolute top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-primary transition-colors start-4"
                        />
                        <input
                            type="text"
                            placeholder={t('searchUsersPlaceholder')}
                            className="workspace-input py-3 w-full md:w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all shadow-none group- ps-11 pe-4"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            aria-label={t('searchUsersPlaceholder')}
                        />
                    </form>

                    <div className="relative group">
                        <Filter
                            size={18}
                            className="absolute top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-primary transition-colors pointer-events-none start-4"
                        />
                        <select
                            className="workspace-select appearance-none py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none cursor-pointer transition-all shadow-none group- ps-11 pe-12"
                            value={filters.role}
                            onChange={(e) => {
                                setFilters((prev: any) => ({
                                    ...prev,
                                    role: e.target.value,
                                }));
                                setPagination((prev: any) => ({
                                    ...prev,
                                    page: 1,
                                }));
                            }}
                            aria-label={String(t('allRoles'))}
                        >
                            <option value="">{t('allRoles')}</option>
                            <option value={UserRole.CUSTOMER}>
                                {t('customer')}
                            </option>
                            <option value={UserRole.STORE_OWNER}>
                                {t('storeOwner')}
                            </option>
                            <option value={UserRole.EMPLOYEE}>
                                {t('employee')}
                            </option>
                            <option value={UserRole.DELIVERY}>
                                {t('delivery')}
                            </option>
                            <option value={UserRole.ADMIN}>{t('admin')}</option>
                        </select>
                    </div>

                    <div className="relative group">
                        <Filter
                            size={18}
                            className="absolute top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-primary transition-colors pointer-events-none start-4"
                        />
                        <select
                            className="workspace-select appearance-none py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none cursor-pointer transition-all shadow-none group- ps-11 pe-12"
                            value={filters.status || ''}
                            onChange={(e) => {
                                setFilters((prev: any) => ({
                                    ...prev,
                                    status: e.target.value,
                                }));
                                setPagination((prev: any) => ({
                                    ...prev,
                                    page: 1,
                                }));
                            }}
                            aria-label={String(t('common:status'))}
                        >
                            <option value="">{t('common:status')}</option>
                            <option value="true">{t('common:active')}</option>
                            <option value="false">
                                {t('common:inactive')}
                            </option>
                        </select>
                    </div>
                </div>
            </div>

            <div className="table-container">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-32 gap-6">
                        <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-lg animate-spin" />
                        <div className="text-slate-500 font-semibold   text-xs">
                            {t('common:loading')}...
                        </div>
                    </div>
                ) : (
                    <WorkspaceTableScroll className="overflow-x-auto custom-scrollbar">
                        <table className="workspace-table w-full border-collapse">
                            <thead>
                                <tr className="bg-slate-50/80 dark:bg-slate-800/80">
                                    <th className="table-header-cell text-start">
                                        {t('userProfile')}
                                    </th>
                                    <th className="table-header-cell text-start">
                                        {t('permissions')}
                                    </th>
                                    <th className="table-header-cell text-start">
                                        {t('communication')}
                                    </th>
                                    <th className="table-header-cell text-start">
                                        {t('common:status')}
                                    </th>
                                    <th className="table-header-cell text-start">
                                        {t('registration')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                                {users.length > 0 ? (
                                    users.map((user: any) => (
                                        <tr
                                            key={user.id}
                                            className="table-row group"
                                        >
                                            <td className="table-cell">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-11 h-11 rounded-lg bg-slate-900 dark:bg-slate-800 flex items-center justify-center text-white font-semibold shadow-none shadow-none dark:shadow-slate-900/50 rotate-2  transition-transform overflow-hidden">
                                                        {user.profileImage ||
                                                        user.profile?.delivery
                                                            ?.avatarUrl ? (
                                                            <img
                                                                src={
                                                                    user.profileImage ||
                                                                    user.profile
                                                                        ?.delivery
                                                                        ?.avatarUrl
                                                                }
                                                                alt="Image"
                                                                aria-hidden="true"
                                                                className="w-full h-full object-cover"
                                                                onError={(
                                                                    e,
                                                                ) => {
                                                                    (
                                                                        e.target as HTMLImageElement
                                                                    ).style.display =
                                                                        'none';
                                                                }}
                                                            />
                                                        ) : (
                                                            user.name
                                                                .charAt(0)
                                                                .toUpperCase()
                                                        )}
                                                    </div>
                                                    <div className="text-start">
                                                        <div className="text-[15px] font-semibold text-slate-900 dark:text-slate-100 group-hover:text-primary transition-colors">
                                                            {user.name}
                                                        </div>
                                                        <div className="text-xs font-semibold text-slate-500  tracking-tight">
                                                            @{user.username}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="table-cell">
                                                {getRoleBadge(user.role)}
                                            </td>
                                            <td className="table-cell">
                                                <div className="text-sm text-slate-700 dark:text-slate-500 font-semibold">
                                                    {user.email}
                                                </div>
                                                <div className="text-xs text-slate-500 font-medium mt-0.5">
                                                    {user.phone ||
                                                        t('noPhoneSet', {
                                                            defaultValue:
                                                                'No phone set',
                                                        })}
                                                </div>
                                            </td>
                                            <td className="table-cell">
                                                <StatusControl
                                                    onClick={canManageUsers ? () => handleToggleStatus(user) : undefined}
                                                    className={clsx(
                                                        'flex items-center gap-3 px-3 py-1.5 rounded-lg border',
                                                        user.isActive
                                                            ? 'bg-emerald-50 border-emerald-100 text-emerald-600 dark:bg-emerald-900/10 dark:border-emerald-900/30 dark:text-emerald-400'
                                                            : 'bg-slate-50 border-slate-100 text-slate-500 dark:bg-slate-800 dark:border-slate-700',
                                                        canManageUsers && 'workspace-button transition-all active:scale-95 group/status',
                                                        canManageUsers && (user.isActive ? 'hover:bg-emerald-100 dark:hover:bg-emerald-900/30' : 'hover:bg-slate-100 dark:hover:bg-slate-700'),
                                                    )}
                                                >
                                                    <div
                                                        className={clsx(
                                                            'w-2.5 h-2.5 rounded-lg transition-all',
                                                            user.isActive
                                                                ? 'bg-emerald-500 shadow-none group-hover/status:scale-125'
                                                                : 'bg-slate-300 group-hover/status:bg-slate-400',
                                                        )}
                                                    />
                                                    <span className="text-[11px] font-semibold  ">
                                                        {user.isActive
                                                            ? t('common:active')
                                                            : t(
                                                                  'common:inactive',
                                                              )}
                                                    </span>
                                                </StatusControl>
                                            </td>
                                            <td className="table-cell text-sm text-slate-500 font-semibold">
                                                {new Date(
                                                    user.createdAt,
                                                ).toLocaleDateString(
                                                    isRTL ? 'ar-EG' : 'en-US',
                                                    {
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
                                        <td
                                            colSpan={6}
                                            className="text-center py-32"
                                        >
                                            <div className="flex flex-col items-center gap-3">
                                                <Users
                                                    size={48}
                                                    className="text-slate-200"
                                                />
                                                <div className="text-slate-500 font-semibold text-sm tracking-tight italic">
                                                    {t('noUsersFound')}
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </WorkspaceTableScroll>
                )}
            </div>

            <Pagination
                currentPage={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={(page) =>
                    setPagination((prev: any) => ({ ...prev, page }))
                }
                isLoading={loading}
            />

            <ConfirmationModal
                isOpen={canManageUsers && isConfirmingStatus}
                title={t('common:confirmStatusChange')}
                message={t('common:confirmStatusChangeMessage', {
                    name: userToToggle?.name,
                })}
                onConfirm={confirmToggleStatus}
                onCancel={() => {
                    setIsConfirmingStatus(false);
                    setUserToToggle(null);
                }}
                confirmLabel={t('common:update')}
                cancelLabel={t('common:cancel')}
                isLoading={isUpdatingStatus}
                type="warning"
            >
                {userToToggle && (
                    <div className="flex justify-center my-4">
                        <div className="w-20 h-20 rounded-lg bg-slate-900 dark:bg-slate-800 flex items-center justify-center text-white text-2xl font-semibold shadow-none overflow-hidden border-2 border-primary">
                            {userToToggle.profileImage ||
                            userToToggle.profile?.delivery?.avatarUrl ? (
                                <img
                                    src={
                                        userToToggle.profileImage ||
                                        userToToggle.profile?.delivery
                                            ?.avatarUrl
                                    }
                                    alt="Image"
                                    aria-hidden="true"
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                userToToggle.name.charAt(0).toUpperCase()
                            )}
                        </div>
                    </div>
                )}
            </ConfirmationModal>
        </div>
    );
};

export default UsersList;
