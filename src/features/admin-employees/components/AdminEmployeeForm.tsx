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
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useCache } from '../../../contexts/CacheContext';
import clsx from 'clsx';
import { AdminEmployeesApiService } from '../api/admin-employees.api';
import { AdminRolesApiService } from '../../admin-roles/api/admin-roles.api';
import { AdminRole } from '../../admin-roles/models/admin-role.model';

const AdminEmployeeForm = () => {
    const { t } = useTranslation(['common']);
    const { isRTL } = useLanguage();
    const { invalidateCache } = useCache();
    const { id } = useParams();
    const navigate = useNavigate();
    const isEditMode = !!id;

    const [loading, setLoading] = useState(isEditMode);
    const [submitting, setSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [roles, setRoles] = useState<AdminRole[]>([]);

    const [formData, setFormData] = useState({
        name: '',
        username: '', // Wait, does CreateAdminEmployeeDto need username? Actually earlier I added username to the DTO in backend!
        email: '',
        phone: '',
        password: '',
        adminRoleId: '',
        isActive: true,
    });

    useEffect(() => {
        fetchRoles();
        if (isEditMode) {
            fetchEmployee();
        }
    }, [id]);

    const fetchRoles = async () => {
        try {
            const response = await AdminRolesApiService.getAdminRoles();
            let rolesData: AdminRole[] = [];

            if (Array.isArray(response)) {
                rolesData = response;
            } else if (response && Array.isArray((response as any).data)) {
                rolesData = (response as any).data;
            }

            setRoles(rolesData);
        } catch (error) {
            console.error('Failed to fetch admin roles', error);
            toast.error(t('errorFetchingData'));
        }
    };

    const fetchEmployee = async () => {
        try {
            if (!id) return;
            const response =
                await AdminEmployeesApiService.getAdminEmployee(id);
            const employee = (response as any).data || response;

            setFormData({
                name: employee.profile?.user?.name || '',
                username: employee.profile?.user?.username || '',
                email: employee.profile?.user?.email || '',
                phone: employee.profile?.user?.phone || '',
                password: '',
                adminRoleId: employee.adminRoleId || '',
                isActive: employee.isActive ?? true,
            });
        } catch (error) {
            console.error('Failed to fetch admin employee', error);
            toast.error(t('errorFetchingData'));
            navigate('/admin-employees');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);

        try {
            if (isEditMode && id) {
                const { password, ...updateData } = formData;
                const dataToSend = password ? formData : updateData;
                await AdminEmployeesApiService.updateAdminEmployee(
                    id,
                    dataToSend,
                );
                toast.success(t('success'));
            } else {
                await AdminEmployeesApiService.createAdminEmployee(formData);
                toast.success(t('success'));
            }

            invalidateCache('admin-employees');
            navigate('/admin-employees');
        } catch (error: any) {
            console.error('Failed to save admin employee', error);
            const errorData = error.response?.data?.message;
            const message =
                typeof errorData === 'string'
                    ? errorData
                    : Array.isArray(errorData)
                      ? errorData[0]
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
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-4">
                    <WorkspaceIconLink
                        to="/admin-employees"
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
                                ? t('editAdminEmployee')
                                : t('createAdminEmployee')}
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
                <div className="workspace-panel bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-none border border-slate-200 dark:border-slate-800 space-y-6 md:col-span-2">
                    <h3 className="workspace-card-title text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                        <User size={20} className="text-primary" />
                        {t('personalInfo')}
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <label
                                className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                htmlFor="field-adminemployeeform-1"
                            >
                                {t('fullName')}{' '}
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
                                placeholder={t('fullNamePlaceholder')}
                                id="field-adminemployeeform-1"
                                aria-label={String(t('fullName'))}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label
                                className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                htmlFor="field-adminemployeeform-2"
                            >
                                {t('username')}{' '}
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
                                id="field-adminemployeeform-2"
                                aria-label={String(t('username'))}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <label
                                className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                htmlFor="field-adminemployeeform-3"
                            >
                                {t('emailAddress')}{' '}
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
                                    placeholder={t('emailPlaceholder')}
                                    id="field-adminemployeeform-3"
                                    aria-label={String(t('emailAddress'))}
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label
                                className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                htmlFor="field-adminemployeeform-4"
                            >
                                {t('phoneNumber')}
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
                                    placeholder={t('phonePlaceholder')}
                                    id="field-adminemployeeform-4"
                                    aria-label={String(t('phoneNumber'))}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="workspace-panel bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-none border border-slate-200 dark:border-slate-800 space-y-6 md:col-span-2">
                    <h3 className="workspace-card-title text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                        <Shield size={20} className="text-primary" />
                        {t('accountAccess')}
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                            <label
                                className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                htmlFor="field-adminemployeeform-5"
                            >
                                {t('adminRole')}{' '}
                                <span className="text-rose-500">*</span>
                            </label>
                            <select
                                required
                                value={formData.adminRoleId}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        adminRoleId: e.target.value,
                                    })
                                }
                                className="workspace-select w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all appearance-none"
                                id="field-adminemployeeform-5"
                                aria-label={String(t('adminRole'))}
                            >
                                <option value="">
                                    {t('selectRolePlaceholder')}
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
                                htmlFor="field-adminemployeeform-6"
                            >
                                {t('password')}{' '}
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
                                    minLength={6}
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
                                            ? t('leaveBlankToKeepCurrent')
                                            : t('passwordPlaceholder')
                                    }
                                    id="field-adminemployeeform-6"
                                    aria-label={String(t('password'))}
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

                    <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                        <div>
                            <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                                {t('allowLogin')}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-500">
                                {t('allowLoginDesc')}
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
                                aria-label={String(t('allowLogin'))}
                            />
                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 dark:peer-focus:ring-primary/20 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary dark:peer-checked:bg-primary"></div>
                        </label>
                    </div>
                </div>
            </div>
        </form>
    );
};

export default AdminEmployeeForm;
