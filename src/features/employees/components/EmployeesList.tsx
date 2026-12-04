import WorkspaceTableScroll from '../../../components/ui/WorkspaceTableScroll';
import React, { useState, useEffect } from 'react';
import {
    Plus,
    Search,
    Edit,
    Trash2,
    Users,
    Power,
    PowerOff,
    ShieldAlert,
    MapPin,
    Crown,
} from 'lucide-react';
import clsx from 'clsx';
import { useNavigate } from 'react-router-dom';
import { EmployeesService } from '../api/employees.api';
import { getMySubscriptionUsage } from '../../subscriptions/api/subscriptions.api';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { toast } from '../../../utils/toast';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useCache } from '../../../contexts/CacheContext';
import { Employee } from '../models/employee.model';
import { Pagination } from '../../../components/common/Pagination';
import { useSubscription } from '../../../hooks/useSubscription';

const EmployeesList = () => {
    const navigate = useNavigate();
    const { t } = useTranslation(['common']);
    const { isRTL } = useLanguage();
    const { getCache, setCache, invalidateCache } = useCache();
    const { usage } = useSubscription();
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    // Pagination State
    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [totalPages, setTotalPages] = useState(1);

    const [confirmOpen, setConfirmOpen] = useState(false);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [actionType, setActionType] = useState<'delete' | 'toggle'>('delete');
    const [actionId, setActionId] = useState<string | null>(null);
    const [isActiveStatus, setIsActiveStatus] = useState(false);

    // Search Debounce
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    // Fetch when params change
    useEffect(() => {
        fetchEmployees();
    }, [page, debouncedSearch]);

    // Reset page when search changes
    useEffect(() => {
        setPage(1);
    }, [debouncedSearch]);

    // Refetch data when component becomes visible (e.g., navigating back from form)
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (!document.hidden) {
                fetchEmployees();
            }
        };

        const handleFocus = () => {
            fetchEmployees();
        };

        // Listen for visibility changes and window focus
        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('focus', handleFocus);

        return () => {
            document.removeEventListener(
                'visibilitychange',
                handleVisibilityChange,
            );
            window.removeEventListener('focus', handleFocus);
        };
    }, [page, debouncedSearch]);

    const fetchEmployees = async () => {
        try {
            setLoading(true);

            const params: any = {
                page,
                limit,
                search: debouncedSearch || undefined,
            };

            // Check cache first
            const cacheKey = 'employees';
            const cachedData = getCache<any>(cacheKey, params);
            if (cachedData) {
                if (cachedData.data) {
                    setEmployees(cachedData.data);
                    if (cachedData.meta) {
                        setTotalPages(cachedData.meta.totalPages || 1);
                    } else if (cachedData.pagination) {
                        setTotalPages(cachedData.pagination.totalPages || 1);
                    }
                } else if (Array.isArray(cachedData)) {
                    setEmployees(cachedData);
                    setTotalPages(1);
                }
                setLoading(false);
                return;
            }

            const response: any = await EmployeesService.getEmployees(params);

            // Handle different response structures
            // EmployeesService.getEmployees return type says { data: Employee[], pagination: any }
            // But checking what api actually returns is safer

            if (response && response.data) {
                setEmployees(response.data);
                if (response.pagination) {
                    setTotalPages(response.pagination.totalPages || 1);
                } else if (response.meta) {
                    setTotalPages(response.meta.totalPages || 1);
                }

                setCache(cacheKey, response, params);
            } else if (Array.isArray(response)) {
                // Fallback if API returns array directly
                setEmployees(response);
                setTotalPages(1);
                setCache(cacheKey, response, params);
            } else {
                setEmployees([]);
                setTotalPages(1);
            }
        } catch (error) {
            console.error('Failed to fetch employees', error);
            toast.error(t('errorFetchingData'));
            setEmployees([]);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = (id: string) => {
        setDeleteId(id);
        setActionType('delete');
        setConfirmOpen(true);
    };

    const handleToggleStatus = (id: string, currentStatus: boolean) => {
        setActionId(id);
        setIsActiveStatus(currentStatus);
        setActionType('toggle');
        setConfirmOpen(true);
    };

    const confirmAction = async () => {
        try {
            if (actionType === 'delete' && deleteId) {
                await EmployeesService.deleteEmployee(deleteId);
                toast.success(t('success'));

                // Immediately remove from local state for better UX
                setEmployees((prevEmployees) =>
                    prevEmployees.filter((emp) => emp.id !== deleteId),
                );

                // Invalidate cache after delete
                invalidateCache('employees');
            } else if (actionType === 'toggle' && actionId) {
                await EmployeesService.toggleStatus(actionId, !isActiveStatus);
                toast.success(t('success'));

                // Optimistic update
                setEmployees((prev) =>
                    prev.map((emp) =>
                        emp.id === actionId
                            ? { ...emp, isActive: !isActiveStatus }
                            : emp,
                    ),
                );

                // Invalidate cache
                invalidateCache('employees');
            }
        } catch (error) {
            console.error('Failed to perform action', error);
            toast.error(t('error'));
            // Refetch on error to restore correct state
            fetchEmployees();
        } finally {
            setConfirmOpen(false);
            setDeleteId(null);
            setActionId(null);
        }
    };

    return (
        <div className="workspace-page p-6 space-y-6">
            {/* Header Section */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className={isRTL ? 'text-right' : 'text-left'}>
                    <h1 className="workspace-page-title text-3xl font-semibold text-slate-900 dark:text-white tracking-tight">
                        {t('employees')}
                    </h1>
                    <p className="text-slate-500 dark:text-slate-500 mt-1">
                        {t('manageEmployeesDesc', {
                            defaultValue: 'Manage store staff and their access',
                        })}
                    </p>
                </div>
                {usage &&
                usage.limits.staff_accounts !== -1 &&
                usage.usage.staff_accounts >= usage.limits.staff_accounts ? (
                    <button
                        onClick={() => navigate('/subscription')}
                        className="workspace-button flex items-center justify-center gap-2 bg-primary   text-white px-5 py-2.5 rounded-lg   transition-colors w-full sm:w-auto font-medium shadow-none hover:shadow-none"
                        title={t('common:upgradeRequired', {
                            feature: t('common:staffAccountsLimit'),
                        })}
                    >
                        <Crown size={20} className="text-amber-100" />
                        <span>
                            {t('addEmployee', { defaultValue: 'Add Employee' })}
                        </span>
                    </button>
                ) : (
                    <button
                        onClick={async () => {
                            try {
                                const usage = await getMySubscriptionUsage();
                                if (
                                    usage.limits.staff_accounts !== -1 &&
                                    usage.limits.staff_accounts <=
                                        usage.usage.staff_accounts
                                ) {
                                    toast.error(
                                        t('common:upgradeRequired', {
                                            feature: t(
                                                'common:staffAccountsLimit',
                                                {
                                                    defaultValue:
                                                        'staff accounts',
                                                },
                                            ),
                                        }),
                                    );
                                    navigate('/subscription');
                                    return;
                                }
                                navigate('/employees/new');
                            } catch (err) {
                                toast.error(t('common:errorCheckingLimits'));
                            }
                        }}
                        className="workspace-button flex items-center gap-2 bg-primary hover:bg-primary text-white px-5 py-2.5 rounded-lg shadow-none hover:shadow-none transition-all duration-200 font-medium"
                        aria-label={String(
                            t('addEmployee', { defaultValue: 'Add Employee' }),
                        )}
                    >
                        <Plus size={20} />
                        <span>
                            {t('addEmployee', { defaultValue: 'Add Employee' })}
                        </span>
                    </button>
                )}
            </div>

            {/* Search Bar */}
            <div className="workspace-panel bg-white dark:bg-slate-900 rounded-2xl shadow-none border border-slate-200 dark:border-slate-800 p-4">
                <div className="relative">
                    <Search
                        className={clsx(
                            'absolute top-1/2 -translate-y-1/2 text-slate-500',
                            isRTL ? 'right-3' : 'left-3',
                        )}
                        size={20}
                    />
                    <input
                        type="text"
                        placeholder={t('searchEmployeePlaceholder', {
                            defaultValue: 'Search by name or email...',
                        })}
                        className={
                            'workspace-input ' +
                            (clsx(
                                'w-full py-2.5 bg-slate-50 dark:bg-slate-800 border-transparent focus:bg-white dark:focus:bg-slate-900 border focus:border-primary/20 rounded-xl transition-all duration-200 outline-none',
                                isRTL ? 'pr-10 pl-4 text-right' : 'pl-10 pr-4',
                            ) || '')
                        }
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        aria-label={t('searchEmployeePlaceholder', {
                            defaultValue: 'Search by name or email...',
                        })}
                    />
                </div>
            </div>

            {/* Employees Table */}
            <div className="workspace-panel bg-white dark:bg-slate-900 rounded-2xl shadow-none border border-slate-200 dark:border-slate-800 overflow-hidden">
                <WorkspaceTableScroll className="overflow-x-auto">
                    <table
                        className={
                            'workspace-table ' +
                            (clsx(
                                'w-full border-collapse',
                                isRTL ? 'text-right' : 'text-left',
                            ) || '')
                        }
                    >
                        <thead>
                            <tr className="bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                                <th className="px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                                    {t('employee', {
                                        defaultValue: 'Employee',
                                    })}
                                </th>
                                <th className="px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                                    {t('role', { defaultValue: 'Role' })}
                                </th>
                                <th className="px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                                    {t('branch', { defaultValue: 'Branch' })}
                                </th>
                                <th className="px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                                    {t('contact', { defaultValue: 'Contact' })}
                                </th>
                                <th className="px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                                    {t('status')}
                                </th>
                                <th
                                    className={clsx(
                                        'px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ',
                                        isRTL ? 'text-left' : 'text-right',
                                    )}
                                >
                                    {t('actions')}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {loading ? (
                                [...Array(5)].map((_, i) => (
                                    <tr key={i} className="animate-pulse">
                                        <td className="px-6 py-4">
                                            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-48"></div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-32"></div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-28"></div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-40"></div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-16"></div>
                                        </td>
                                        <td className="px-6 py-4"></td>
                                    </tr>
                                ))
                            ) : employees.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="px-6 py-12 text-center"
                                    >
                                        <div className="flex flex-col items-center justify-center text-slate-500">
                                            <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-full mb-4">
                                                <Users
                                                    size={48}
                                                    strokeWidth={1}
                                                    className="text-slate-500 dark:text-slate-600"
                                                />
                                            </div>
                                            <p className="text-lg font-medium text-slate-600 dark:text-slate-500">
                                                {t('noDataFound')}
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                employees.map((emp) => (
                                    <tr
                                        key={emp.id}
                                        className="group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors duration-200"
                                    >
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full overflow-hidden bg-primary/10 dark:bg-primary flex items-center justify-center text-primary dark:text-primary font-semibold text-sm border-2 border-white dark:border-slate-800 shadow-none">
                                                    {emp.profileImage ? (
                                                        <img
                                                            src={
                                                                emp.profileImage
                                                            }
                                                            alt={emp.name}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        (emp.name || '')
                                                            .charAt(0)
                                                            .toUpperCase()
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-slate-800 dark:text-white">
                                                        {emp.name}
                                                    </div>
                                                    <div className="text-xs text-slate-500">
                                                        {emp.username}
                                                    </div>
                                                    {(emp as any)
                                                        .isOverLimit && (
                                                        <div className="mt-1 flex items-center gap-1.5 text-amber-600 dark:text-amber-400 text-xs font-medium bg-amber-50 dark:bg-amber-900/20 px-3 py-1.5 rounded-lg w-fit">
                                                            <ShieldAlert
                                                                size={14}
                                                            />
                                                            {t(
                                                                'common:notAvailableInPlan',
                                                                {
                                                                    defaultValue:
                                                                        'Not available in your current plan',
                                                                },
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/5 text-primary dark:bg-primary dark:text-primary">
                                                {emp.employeeRole?.name ||
                                                    t(emp.role)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            {(emp as any).branch ? (
                                                <div className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-500">
                                                    <MapPin
                                                        size={14}
                                                        className="text-primary flex-shrink-0"
                                                    />
                                                    <span className="text-sm leading-snug">
                                                        {isRTL
                                                            ? [
                                                                  (emp as any)
                                                                      .branch
                                                                      ?.town
                                                                      ?.arName ||
                                                                      (
                                                                          emp as any
                                                                      ).branch
                                                                          ?.town
                                                                          ?.enName,
                                                                  (emp as any)
                                                                      .branch
                                                                      ?.place
                                                                      ?.arName ||
                                                                      (
                                                                          emp as any
                                                                      ).branch
                                                                          ?.place
                                                                          ?.enName,
                                                                  (emp as any)
                                                                      .branch
                                                                      ?.addressAr ||
                                                                      (
                                                                          emp as any
                                                                      ).branch
                                                                          ?.addressEn,
                                                              ]
                                                                  .filter(
                                                                      Boolean,
                                                                  )
                                                                  .join(' - ')
                                                            : [
                                                                  (emp as any)
                                                                      .branch
                                                                      ?.town
                                                                      ?.enName ||
                                                                      (
                                                                          emp as any
                                                                      ).branch
                                                                          ?.town
                                                                          ?.arName,
                                                                  (emp as any)
                                                                      .branch
                                                                      ?.place
                                                                      ?.enName ||
                                                                      (
                                                                          emp as any
                                                                      ).branch
                                                                          ?.place
                                                                          ?.arName,
                                                                  (emp as any)
                                                                      .branch
                                                                      ?.addressEn ||
                                                                      (
                                                                          emp as any
                                                                      ).branch
                                                                          ?.addressAr,
                                                              ]
                                                                  .filter(
                                                                      Boolean,
                                                                  )
                                                                  .join(' - ')}
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-500">
                                                    {t('allBranches', {
                                                        defaultValue:
                                                            'All Branches',
                                                    })}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600 dark:text-slate-500 text-sm">
                                            <div className="flex flex-col gap-1">
                                                <span>{emp.email}</span>
                                                {emp.phone && (
                                                    <span className="text-xs text-slate-500">
                                                        {emp.phone}
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span
                                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                                                    emp.isActive
                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800'
                                                        : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-800'
                                                }`}
                                            >
                                                <span
                                                    className={clsx(
                                                        'w-1.5 h-1.5 rounded-full',
                                                        isRTL
                                                            ? 'ml-1.5'
                                                            : 'mr-1.5',
                                                        emp.isActive
                                                            ? 'bg-emerald-500'
                                                            : 'bg-rose-500',
                                                    )}
                                                />
                                                {emp.isActive
                                                    ? t('active')
                                                    : t('inactive', {
                                                          defaultValue:
                                                              'Inactive',
                                                      })}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div
                                                className={clsx(
                                                    'flex items-center gap-2 transition-opacity duration-200',
                                                    isRTL
                                                        ? 'justify-start'
                                                        : 'justify-end',
                                                )}
                                            >
                                                <button
                                                    onClick={() =>
                                                        navigate(
                                                            `/employees/edit/${emp.id}`,
                                                        )
                                                    }
                                                    className="workspace-icon-button p-2 text-slate-500 hover:text-primary hover:bg-primary/5 dark:hover:bg-primary rounded-lg transition-all"
                                                    title={t('edit')}
                                                >
                                                    <Edit size={18} />
                                                </button>
                                                <button
                                                    onClick={() =>
                                                        handleToggleStatus(
                                                            emp.id,
                                                            emp.isActive,
                                                        )
                                                    }
                                                    className={
                                                        'workspace-button ' +
                                                        (clsx(
                                                            'p-2 rounded-lg transition-all',
                                                            emp.isActive
                                                                ? 'text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/30'
                                                                : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30',
                                                        ) || '')
                                                    }
                                                    title={
                                                        emp.isActive
                                                            ? t('deactivate')
                                                            : t('activate')
                                                    }
                                                >
                                                    {emp.isActive ? (
                                                        <PowerOff size={18} />
                                                    ) : (
                                                        <Power size={18} />
                                                    )}
                                                </button>
                                                <button
                                                    onClick={() =>
                                                        handleDelete(emp.id)
                                                    }
                                                    className="workspace-icon-button p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-all"
                                                    title={t('delete')}
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </WorkspaceTableScroll>
            </div>

            <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
                isLoading={loading}
            />

            <ConfirmModal
                isOpen={confirmOpen}
                title={
                    actionType === 'delete'
                        ? t('deleteEmployee', {
                              defaultValue: 'Delete Employee',
                          })
                        : isActiveStatus
                          ? t('deactivateEmployee', {
                                defaultValue: 'Deactivate Employee',
                            })
                          : t('activateEmployee', {
                                defaultValue: 'Activate Employee',
                            })
                }
                message={
                    actionType === 'delete'
                        ? t('deleteEmployeeConfirmation', {
                              defaultValue:
                                  'Are you sure you want to delete this employee?',
                          })
                        : t('toggleEmployeeStatusConfirmation', {
                              defaultValue:
                                  'Are you sure you want to change this employee status?',
                          })
                }
                onConfirm={confirmAction}
                onCancel={() => setConfirmOpen(false)}
            />
        </div>
    );
};

export default EmployeesList;
