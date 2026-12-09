import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import WorkspaceIconButton from '../../../components/ui/WorkspaceIconButton';
import WorkspaceIconLink from '../../../components/ui/WorkspaceIconLink';
import React, { useState, useEffect } from 'react';
import { toast } from '../../../utils/toast';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
    ArrowLeft,
    Save,
    User,
    Key,
    Mail,
    Phone,
    Shield,
    Eye,
    EyeOff,
    MapPin,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useCache } from '../../../contexts/CacheContext';
import clsx from 'clsx';
import { EmployeesService } from '../api/employees.api';
import { RolesService } from '../../roles/api/roles.api';
import { Role } from '../../roles/models/role.model';
import { branchesApi } from '../../branches/api/branches.api';
import { Branch } from '../../../types/branch';

const EmployeeForm = () => {
    const { t } = useTranslation(['common']);
    const { isRTL } = useLanguage();
    const { invalidateCache, getCache, setCache } = useCache();
    const { id } = useParams();
    const navigate = useNavigate();
    const isEditMode = !!id;

    const [loading, setLoading] = useState(isEditMode);
    const [submitting, setSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [roles, setRoles] = useState<Role[]>([]);
    const [branches, setBranches] = useState<Branch[]>([]);

    const [formData, setFormData] = useState({
        name: '',
        username: '',
        email: '',
        phone: '',
        password: '',
        roleId: '',
        branchId: '',
        isActive: true,
    });

    useEffect(() => {
        fetchRoles();
        fetchBranches();
        if (isEditMode) {
            fetchEmployee();
        }
    }, [id]);

    const fetchRoles = async () => {
        try {
            const response = await RolesService.getRoles();
            let rolesData: Role[] = [];

            if (Array.isArray(response)) {
                rolesData = response;
            } else if (response && Array.isArray((response as any).data)) {
                rolesData = (response as any).data;
            }

            setRoles(rolesData);
        } catch (error) {
            console.error('Failed to fetch roles', error);
            toast.error(t('errorFetchingData'));
        }
    };

    const fetchBranches = async () => {
        try {
            const response = await branchesApi.findAllByStore();
            setBranches(response);
        } catch (error) {
            console.error('Failed to fetch branches', error);
        }
    };

    const fetchEmployee = async () => {
        try {
            if (!id) return;
            const response = await EmployeesService.getEmployee(id);
            const employee = (response as any).data || response;

            setFormData({
                name: employee.name || '',
                username: employee.username || '',
                email: employee.email || '',
                phone: employee.phone || '',
                password: '', // Don't fill password on edit
                roleId: employee.roleId || '',
                branchId: employee.branchId || '',
                isActive: employee.isActive ?? true,
            });
        } catch (error) {
            console.error('Failed to fetch employee', error);
            toast.error(t('errorFetchingData'));
            navigate('/employees');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);

        try {
            let savedEmployee;
            if (isEditMode && id) {
                // Remove password if empty
                const { password, ...updateData } = formData;
                savedEmployee = await EmployeesService.updateEmployee(id, updateData);
                if (password) {
                    await EmployeesService.updatePassword(id, password);
                }

                toast.success(t('success'));
            } else {
                savedEmployee = await EmployeesService.createEmployee(formData);
                toast.success(t('success'));
            }

            // Invalidate cache to ensure list view fetches fresh data
            invalidateCache('employees');
            navigate('/employees');
        } catch (error: any) {
            console.error('Failed to save employee', error);
            const errorData = error.response?.data?.message;
            const errorKey =
                typeof errorData === 'string'
                    ? errorData
                    : Array.isArray(errorData)
                      ? errorData[0]
                      : null;
            const message = errorKey
                ? String(t(`common:${errorKey}`, errorKey))
                : t('error');
            toast.error(message);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <LoadingSkeleton />;
    }

    return (
        <form onSubmit={handleSubmit} className="workspace-form p-6 space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-4">
                    <WorkspaceIconLink
                        to="/employees"
                        className="p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-none"
                        action="back"
                    >
                        <ArrowLeft
                            size={20}
                            className={clsx(isRTL && 'rotate-180')}
                        />
                    </WorkspaceIconLink>
                    <div>
                        <h1 className="workspace-page-title text-2xl font-semibold text-slate-900 dark:text-white">
                            {isEditMode
                                ? t('editEmployee', {
                                      defaultValue: 'Edit Employee',
                                  })
                                : t('createEmployee', {
                                      defaultValue: 'Create New Employee',
                                  })}
                        </h1>
                    </div>
                </div>
                <button
                    type="submit"
                    disabled={submitting}
                    className="workspace-button flex items-center gap-2 bg-primary hover:bg-primary text-white px-6 py-2.5 rounded-xl shadow-none hover:shadow-none transition-all duration-200 font-medium disabled:opacity-70 disabled:cursor-not-allowed"
                    aria-label={String(t('save'))}
                >
                    {submitting ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                        <Save size={20} />
                    )}
                    <span>{t('save')}</span>
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Personal Info */}
                <div className="workspace-panel bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-none border border-slate-200 dark:border-slate-800 space-y-6 md:col-span-2">
                    <h3 className="workspace-card-title text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                        <User size={20} className="text-primary" />
                        {t('personalInfo', {
                            defaultValue: 'Personal Information',
                        })}
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <label
                                className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                htmlFor="field-employeeform-1"
                            >
                                {t('fullName', { defaultValue: 'Full Name' })}{' '}
                                <span className="text-rose-500">*</span>
                            </label>
                            <input
                                type="text"
                                required
                                value={formData.name}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        name: e.target.value,
                                    })
                                }
                                className="workspace-input w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all"
                                id="field-employeeform-1"
                                aria-label={String(
                                    t('fullName', {
                                        defaultValue: 'Full Name',
                                    }),
                                )}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label
                                className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                htmlFor="field-employeeform-2"
                            >
                                {t('username', { defaultValue: 'Username' })}{' '}
                                <span className="text-rose-500">*</span>
                            </label>
                            <input
                                type="text"
                                required
                                value={formData.username}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        username: e.target.value,
                                    })
                                }
                                className="workspace-input w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all"
                                id="field-employeeform-2"
                                aria-label={String(
                                    t('username', { defaultValue: 'Username' }),
                                )}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <label
                                className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                htmlFor="field-employeeform-3"
                            >
                                {t('email', { defaultValue: 'Email Address' })}{' '}
                                <span className="text-rose-500">*</span>
                            </label>
                            <div className="relative">
                                <Mail
                                    size={18}
                                    className={clsx(
                                        'absolute top-1/2 -translate-y-1/2 text-slate-500',
                                        isRTL ? 'right-3' : 'left-3',
                                    )}
                                />
                                <input
                                    type="email"
                                    required
                                    value={formData.email}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            email: e.target.value,
                                        })
                                    }
                                    className={
                                        'workspace-input ' +
                                        (clsx(
                                            'w-full py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all',
                                            isRTL ? 'pr-10 pl-4' : 'pl-10 pr-4',
                                        ) || '')
                                    }
                                    id="field-employeeform-3"
                                    aria-label={String(
                                        t('email', {
                                            defaultValue: 'Email Address',
                                        }),
                                    )}
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label
                                className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                htmlFor="field-employeeform-4"
                            >
                                {t('phone', { defaultValue: 'Phone Number' })}
                            </label>
                            <div className="relative">
                                <Phone
                                    size={18}
                                    className={clsx(
                                        'absolute top-1/2 -translate-y-1/2 text-slate-500',
                                        isRTL ? 'right-3' : 'left-3',
                                    )}
                                />
                                <input
                                    type="text"
                                    value={formData.phone}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            phone: e.target.value,
                                        })
                                    }
                                    className={
                                        'workspace-input ' +
                                        (clsx(
                                            'w-full py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all',
                                            isRTL ? 'pr-10 pl-4' : 'pl-10 pr-4',
                                        ) || '')
                                    }
                                    id="field-employeeform-4"
                                    aria-label={String(
                                        t('phone', {
                                            defaultValue: 'Phone Number',
                                        }),
                                    )}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Account & Role */}
                <div className="workspace-panel bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-none border border-slate-200 dark:border-slate-800 space-y-6 md:col-span-2">
                    <h3 className="workspace-card-title text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                        <Shield size={20} className="text-primary" />
                        {t('accountAccess', {
                            defaultValue: 'Account & Access',
                        })}
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <label
                                className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                htmlFor="field-employeeform-5"
                            >
                                {t('role', { defaultValue: 'Role' })}{' '}
                                <span className="text-rose-500">*</span>
                            </label>
                            <select
                                required
                                value={formData.roleId}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        roleId: e.target.value,
                                    })
                                }
                                className="workspace-select w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all appearance-none"
                                id="field-employeeform-5"
                                aria-label={String(
                                    t('role', { defaultValue: 'Role' }),
                                )}
                            >
                                <option value="">
                                    {t('selectRole', {
                                        defaultValue: 'Select a role...',
                                    })}
                                </option>
                                {Array.isArray(roles) &&
                                    roles.map((role) => (
                                        <option
                                            key={role.id}
                                            value={role.id}
                                            disabled={!role.isActive}
                                        >
                                            {role.name}{' '}
                                            {!role.isActive &&
                                                `(${t('inactive')})`}
                                        </option>
                                    ))}
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <label
                                className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                htmlFor="field-employeeform-6"
                            >
                                {t('assignToBranch', {
                                    defaultValue: 'Assign to Branch',
                                })}
                            </label>
                            <div className="relative">
                                <MapPin
                                    size={18}
                                    className={clsx(
                                        'absolute top-1/2 -translate-y-1/2 text-slate-500 font-semibold',
                                        isRTL ? 'right-3' : 'left-3',
                                    )}
                                />
                                <select
                                    value={formData.branchId}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            branchId: e.target.value,
                                        })
                                    }
                                    className={
                                        'workspace-select ' +
                                        (clsx(
                                            'w-full py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all appearance-none',
                                            isRTL ? 'pr-10 pl-4' : 'pl-10 pr-4',
                                        ) || '')
                                    }
                                    id="field-employeeform-6"
                                    aria-label={String(
                                        t('assignToBranch', {
                                            defaultValue: 'Assign to Branch',
                                        }),
                                    )}
                                >
                                    <option value="">
                                        {t('allBranches', {
                                            defaultValue:
                                                'All Branches (Super Access)',
                                        })}
                                    </option>
                                    {Array.isArray(branches) &&
                                        branches.map((branch) => (
                                            <option
                                                key={branch.id}
                                                value={branch.id}
                                            >
                                                {isRTL
                                                    ? [
                                                          branch.town?.arName ||
                                                              branch.town
                                                                  ?.enName,
                                                          branch.place
                                                              ?.arName ||
                                                              branch.place
                                                                  ?.enName,
                                                          branch.addressAr ||
                                                              branch.addressEn,
                                                      ]
                                                          .filter(Boolean)
                                                          .join(' - ')
                                                    : [
                                                          branch.town?.enName ||
                                                              branch.town
                                                                  ?.arName,
                                                          branch.place
                                                              ?.enName ||
                                                              branch.place
                                                                  ?.arName,
                                                          branch.addressEn ||
                                                              branch.addressAr,
                                                      ]
                                                          .filter(Boolean)
                                                          .join(' - ')}
                                            </option>
                                        ))}
                                </select>
                            </div>
                            <p className="text-xs text-slate-500 mt-1 pl-1">
                                {t('branchAssignmentDesc', {
                                    defaultValue:
                                        'Leave empty to allow employee to manage all branches',
                                })}
                            </p>
                        </div>
                        <div className="space-y-1.5">
                            <label
                                className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                htmlFor="field-employeeform-7"
                            >
                                {t('password', { defaultValue: 'Password' })}{' '}
                                {isEditMode ? (
                                    ''
                                ) : (
                                    <span className="text-rose-500">*</span>
                                )}
                            </label>
                            <div className="relative">
                                <Key
                                    size={18}
                                    className={clsx(
                                        'absolute top-1/2 -translate-y-1/2 text-slate-500',
                                        isRTL ? 'right-3' : 'left-3',
                                    )}
                                />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    required={!isEditMode}
                                    minLength={8}
                                    value={formData.password}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            password: e.target.value,
                                        })
                                    }
                                    className={
                                        'workspace-input ' +
                                        (clsx(
                                            'w-full py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all',
                                            isRTL
                                                ? 'pr-10 pl-10'
                                                : 'pl-10 pr-10',
                                        ) || '')
                                    }
                                    placeholder={
                                        isEditMode
                                            ? t('leaveBlankToKeepCurrent', {
                                                  defaultValue:
                                                      'Leave blank to keep current',
                                              })
                                            : ''
                                    }
                                    id="field-employeeform-7"
                                    aria-label={String(
                                        t('password', {
                                            defaultValue: 'Password',
                                        }),
                                    )}
                                />
                                <WorkspaceIconButton
                                    type="button"
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                    className={
                                        'workspace-button ' +
                                        (clsx(
                                            'absolute top-1/2 -translate-y-1/2 text-slate-500 hover:text-primary transition-colors',
                                            isRTL ? 'left-3' : 'right-3',
                                        ) || '')
                                    }
                                    action="togglePassword"
                                >
                                    {showPassword ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </WorkspaceIconButton>
                            </div>
                        </div>
                    </div>

                    {/* Status */}
                    <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                        <div>
                            <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                                {t('activeStatus', {
                                    defaultValue: 'Active Status',
                                })}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-500">
                                {t('employeeActiveDesc', {
                                    defaultValue: 'Allow this user to log in',
                                })}
                            </span>
                        </div>
                        <label className="workspace-label relative inline-flex items-center cursor-pointer">
                            <input
                                type="checkbox"
                                className="workspace-choice sr-only peer"
                                checked={formData.isActive}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        isActive: e.target.checked,
                                    })
                                }
                                aria-label={String(
                                    t('activeStatus', {
                                        defaultValue: 'Active Status',
                                    }),
                                )}
                            />
                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 dark:peer-focus:ring-primary/20 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary dark:peer-checked:bg-primary"></div>
                        </label>
                    </div>
                </div>
            </div>
        </form>
    );
};

export default EmployeeForm;
