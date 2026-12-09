import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import WorkspaceIconLink from '../../../components/ui/WorkspaceIconLink';
import React, { useState, useEffect } from 'react';
import clsx from 'clsx';
import { toast } from '../../../utils/toast';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Save, Shield, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useCache } from '../../../contexts/CacheContext';
import { AdminRolesApiService } from '../api/admin-roles.api';
import { AdminPermissionGroup } from '../../../types/admin-permissions';

const AdminRoleForm = () => {
    const { t } = useTranslation(['common']);
    const { isRTL } = useLanguage();
    const { invalidateCache } = useCache();
    const { id } = useParams();
    const navigate = useNavigate();
    const isEditMode = !!id;

    const [loading, setLoading] = useState(isEditMode);
    const [submitting, setSubmitting] = useState(false);
    const [permissionsData, setPermissionsData] = useState<{
        categories: string[];
        permissions: AdminPermissionGroup[];
    } | null>(null);

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        permissions: [] as string[],
        isActive: true,
    });

    useEffect(() => {
        const data = AdminRolesApiService.getPermissions();
        setPermissionsData(data);
        if (isEditMode) {
            fetchRole();
        }
    }, [id]);

    const fetchRole = async () => {
        try {
            if (!id) return;
            const response = await AdminRolesApiService.getAdminRole(id);
            const role =
                (response as any).data && (response as any).name === undefined
                    ? (response as any).data
                    : response;

            setFormData({
                name: role.name || '',
                description: role.description || '',
                permissions: role.permissions || [],
                isActive: role.isActive ?? true,
            });
        } catch (error) {
            console.error('Failed to fetch admin role', error);
            toast.error(t('errorFetchingData'));
            navigate('/admin-roles');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);

        try {
            if (isEditMode && id) {
                await AdminRolesApiService.updateAdminRole(id, formData);
                toast.success(t('success'));
            } else {
                await AdminRolesApiService.createAdminRole(formData);
                toast.success(t('success'));
            }

            invalidateCache('admin-roles');
            navigate('/admin-roles');
        } catch (error: any) {
            console.error('Failed to save admin role', error);
            const errorMessage = error.response?.data?.message;
            toast.error(errorMessage || t('error'));
        } finally {
            setSubmitting(false);
        }
    };

    const togglePermission = (key: string) => {
        setFormData((prev) => {
            const exists = prev.permissions.includes(key);
            if (exists) {
                return {
                    ...prev,
                    permissions: prev.permissions.filter((p) => p !== key),
                };
            } else {
                return { ...prev, permissions: [...prev.permissions, key] };
            }
        });
    };

    const toggleGroup = (keys: string[]) => {
        setFormData((prev) => {
            const allSelected = keys.every((key) =>
                prev.permissions.includes(key),
            );
            if (allSelected) {
                return {
                    ...prev,
                    permissions: prev.permissions.filter(
                        (p) => !keys.includes(p),
                    ),
                };
            } else {
                const newPermissions = new Set([...prev.permissions, ...keys]);
                return { ...prev, permissions: Array.from(newPermissions) };
            }
        });
    };

    if (loading) {
        return <LoadingSkeleton />;
    }

    return (
        <form onSubmit={handleSubmit} className="workspace-form p-6 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-4">
                    <WorkspaceIconLink
                        to="/admin-roles"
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
                                ? t('editAdminRole')
                                : t('createAdminRole')}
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

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1 space-y-6">
                    <div className="workspace-panel bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-none border border-slate-200 dark:border-slate-800 space-y-6">
                        <h3 className="workspace-card-title text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                            <Shield size={20} className="text-primary" />
                            {t('roleDetails')}
                        </h3>

                        <div className="space-y-1.5">
                            <label
                                className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                htmlFor="field-adminroleform-1"
                            >
                                {t('roleName')}{' '}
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
                                placeholder={t('roleNamePlaceholder')}
                                id="field-adminroleform-1"
                                aria-label={String(t('roleName'))}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label
                                className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                htmlFor="field-adminroleform-2"
                            >
                                {t('description')}
                            </label>
                            <textarea
                                value={formData.description}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        description: e.target.value,
                                    })
                                }
                                rows={4}
                                className="workspace-textarea w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all resize-none"
                                placeholder={t('roleDescriptionPlaceholder')}
                                id="field-adminroleform-2"
                                aria-label={String(t('description'))}
                            />
                        </div>

                        <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                            <div>
                                <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                                    {t('activeStatus')}
                                </span>
                                <span className="text-xs text-slate-500 dark:text-slate-500">
                                    {t('roleActiveDesc')}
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
                                    aria-label={String(t('activeStatus'))}
                                />
                                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 dark:peer-focus:ring-primary/20 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary dark:peer-checked:bg-primary"></div>
                            </label>
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-2 space-y-6">
                    <div className="workspace-panel bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-none border border-slate-200 dark:border-slate-800 space-y-6">
                        <div className="flex items-center justify-between">
                            <h3 className="workspace-card-title text-lg font-semibold text-slate-900 dark:text-white">
                                {t('permissionsTitle')}
                            </h3>
                            <span className="text-sm text-slate-500 font-medium bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">
                                {formData.permissions.length} {t('selected')}
                            </span>
                        </div>

                        <div className="grid grid-cols-1 gap-6">
                            {!permissionsData ||
                            permissionsData.permissions.length === 0 ? (
                                <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                                    <Shield
                                        size={40}
                                        className="mx-auto text-slate-500 dark:text-slate-600 mb-3"
                                    />
                                    <p className="text-slate-500 dark:text-slate-500 font-medium">
                                        {t('noPermissionsFound')}
                                    </p>
                                </div>
                            ) : (
                                permissionsData.permissions.map((group) => {
                                    const groupKeys =
                                        group.permissions?.map((p) => p.key) ||
                                        [];
                                    const isAllSelected = groupKeys.every((k) =>
                                        formData.permissions.includes(k),
                                    );
                                    const isSomeSelected = groupKeys.some((k) =>
                                        formData.permissions.includes(k),
                                    );

                                    return (
                                        <div
                                            key={group.category}
                                            className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-none  transition-shadow"
                                        >
                                            <button
                                                type="button"
                                                aria-pressed={
                                                    isAllSelected
                                                        ? true
                                                        : isSomeSelected
                                                          ? 'mixed'
                                                          : false
                                                }
                                                className="w-full text-start bg-slate-50 dark:bg-slate-800/80 px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between cursor-pointer hover:bg-primary/5 dark:hover:bg-slate-700/50 transition-colors"
                                                onClick={() =>
                                                    toggleGroup(groupKeys)
                                                }
                                            >
                                                <div className="flex flex-col">
                                                    <h4 className="font-semibold text-slate-900 dark:text-white text-base tracking-tight">
                                                        {t(group.category)}
                                                    </h4>
                                                    <p className="text-xs text-slate-500 dark:text-slate-500">
                                                        {group.permissions
                                                            ?.length || 0}{' '}
                                                        {t('permissionsCount')}
                                                    </p>
                                                </div>
                                                <div
                                                    className={clsx(
                                                        'w-6 h-6 rounded-lg border flex items-center justify-center transition-all',
                                                        isAllSelected
                                                            ? 'bg-primary border-primary/20 text-white'
                                                            : isSomeSelected
                                                              ? 'bg-primary/5 border-primary/20 text-primary dark:bg-primary dark:border-primary/20 dark:text-primary'
                                                              : 'border-slate-300 dark:border-slate-600',
                                                    )}
                                                >
                                                    {isAllSelected && (
                                                        <Check
                                                            size={16}
                                                            strokeWidth={3}
                                                        />
                                                    )}
                                                    {isSomeSelected &&
                                                        !isAllSelected && (
                                                            <div className="w-3 h-3 bg-current rounded-sm" />
                                                        )}
                                                </div>
                                            </button>
                                            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                                                {group.permissions?.map(
                                                    (perm) => {
                                                        const isSelected =
                                                            formData.permissions.includes(
                                                                perm.key,
                                                            );
                                                        return (
                                                            <button
                                                                type="button"
                                                                role="checkbox"
                                                                aria-checked={
                                                                    isSelected
                                                                }
                                                                key={perm.key}
                                                                className="w-full text-start flex items-start gap-3 cursor-pointer group"
                                                                onClick={() =>
                                                                    togglePermission(
                                                                        perm.key,
                                                                    )
                                                                }
                                                            >
                                                                <div
                                                                    className={clsx(
                                                                        'mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition-all shrink-0',
                                                                        isSelected
                                                                            ? 'bg-primary border-primary/20 text-white shadow-none'
                                                                            : 'border-slate-300 dark:border-slate-600 group-hover:border-primary/20',
                                                                    )}
                                                                >
                                                                    {isSelected && (
                                                                        <Check
                                                                            size={
                                                                                14
                                                                            }
                                                                            strokeWidth={
                                                                                3
                                                                            }
                                                                        />
                                                                    )}
                                                                </div>
                                                                <div className="space-y-0.5">
                                                                    <p
                                                                        className={clsx(
                                                                            'text-sm font-semibold transition-colors',
                                                                            isSelected
                                                                                ? 'text-primary dark:text-primary'
                                                                                : 'text-slate-800 dark:text-slate-500 group-hover:text-primary',
                                                                        )}
                                                                    >
                                                                        {t(
                                                                            `permissions.${perm.key}.name`,
                                                                        )}
                                                                    </p>
                                                                    <p className="text-xs text-slate-500 dark:text-slate-500 leading-tight whitespace-pre-line">
                                                                        {t(
                                                                            `permissions.${perm.key}.description`,
                                                                        )}
                                                                    </p>
                                                                </div>
                                                            </button>
                                                        );
                                                    },
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </form>
    );
};

export default AdminRoleForm;
