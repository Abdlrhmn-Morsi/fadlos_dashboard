import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import WorkspaceIconLink from '../../../components/ui/WorkspaceIconLink';
import React, { useState, useEffect } from 'react';
import { toast } from '../../../utils/toast';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Save, Search, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useCache } from '../../../contexts/CacheContext';
import { useAppConfig } from '../../../contexts/AppConfigContext';
import { RolesService } from '../api/roles.api';
import { PermissionGroup } from '../../../types/permissions';

const RoleForm = () => {
    const { t } = useTranslation(['common']);
    const { isRTL } = useLanguage();
    const { invalidateCache } = useCache();
    const { id } = useParams();
    const navigate = useNavigate();
    const isEditMode = !!id;
    const { permissionGroups, loading: configLoading } = useAppConfig();

    const [loading, setLoading] = useState(isEditMode);
    const [submitting, setSubmitting] = useState(false);
    const [permissionsData, setPermissionsData] = useState<{
        categories: string[];
        permissions: PermissionGroup[];
    } | null>(null);

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        permissions: [] as string[],
        isActive: true,
    });

    useEffect(() => {
        if (!configLoading && permissionGroups) {
            setPermissionsData({
                categories: permissionGroups.map((g) => g.category),
                permissions: permissionGroups,
            });
        }
        if (isEditMode) {
            fetchRole();
        }
    }, [id, configLoading, permissionGroups]);

    const fetchRole = async () => {
        try {
            if (!id) return;
            const response = await RolesService.getRole(id);
            // Handle { ...role } and { data: { ...role } }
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
            console.error('Failed to fetch role', error);
            toast.error(t('errorFetchingData'));
            navigate('/roles');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);

        try {
            if (isEditMode && id) {
                await RolesService.updateRole(id, formData);
                toast.success(t('success'));
            } else {
                await RolesService.createRole(formData);
                toast.success(t('success'));
            }

            // Invalidate roles cache to refresh the list
            invalidateCache('roles');

            navigate('/roles');
        } catch (error: any) {
            console.error('Failed to save role', error);
            const errorMessage = error.response?.data?.message;
            toast.error(errorMessage ? t(errorMessage) : t('error'));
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
            const allSelected = keys.every((key) => prev.permissions.includes(key));
            if (allSelected) {
                // Deselect all
                return {
                    ...prev,
                    permissions: prev.permissions.filter((p) => !keys.includes(p)),
                };
            } else {
                // Select all
                const newPermissions = new Set([...prev.permissions, ...keys]);
                return { ...prev, permissions: Array.from(newPermissions) };
            }
        });
    };

    const [permissionSearch, setPermissionSearch] = useState('');
    const visibleGroups = (permissionsData?.permissions || [])
        .map((group) => ({
            ...group,
            permissions: (group.permissions || []).filter((perm) =>
                [
                    t(group.category),
                    t(`permissions.${perm.key}.name`, { defaultValue: perm.name }),
                    t(`permissions.${perm.key}.description`, {
                        defaultValue: perm.description || '',
                    }),
                ]
                    .join(' ')
                    .toLowerCase()
                    .includes(permissionSearch.trim().toLowerCase()),
            ),
        }))
        .filter((group) => group.permissions.length);

    if (loading || configLoading) {
        return <LoadingSkeleton />;
    }

    return (
        <form onSubmit={handleSubmit} className="workspace-form operations-page role-editor">
            <header className="operations-heading">
                <div className="operations-heading-with-back">
                    <WorkspaceIconLink to="/roles" action="back">
                        <ArrowLeft size={18} className={isRTL ? 'rotate-180' : ''} />
                    </WorkspaceIconLink>
                    <div>
                        <h1 className="workspace-page-title">
                            {isEditMode ? t('editRole') : t('createRole')}
                        </h1>
                        <p>{t('roleEditorIntro')}</p>
                    </div>
                </div>
                <button
                    type="submit"
                    disabled={submitting}
                    className="workspace-button workspace-button-primary"
                >
                    <Save size={16} aria-hidden="true" />
                    {t(submitting ? 'saving' : 'save')}
                </button>
            </header>
            <div className="role-editor-layout">
                <section className="workspace-panel role-details">
                    <h2>{t('roleDetails')}</h2>
                    <div className="operations-field">
                        <label htmlFor="field-roleform-1">
                            {t('roleName')} <span aria-hidden="true">*</span>
                        </label>
                        <input
                            id="field-roleform-1"
                            className="workspace-input"
                            required
                            value={formData.name}
                            disabled={submitting}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder={t('roleNamePlaceholder')}
                        />
                    </div>
                    <div className="operations-field">
                        <label htmlFor="field-roleform-2">{t('description')}</label>
                        <textarea
                            id="field-roleform-2"
                            className="workspace-textarea"
                            rows={4}
                            disabled={submitting}
                            value={formData.description}
                            onChange={(e) =>
                                setFormData({ ...formData, description: e.target.value })
                            }
                            placeholder={t('roleDescriptionPlaceholder')}
                        />
                    </div>
                    <label className="role-active">
                        <input
                            type="checkbox"
                            className="workspace-choice"
                            checked={formData.isActive}
                            disabled={submitting}
                            onChange={(e) =>
                                setFormData({ ...formData, isActive: e.target.checked })
                            }
                            aria-describedby="role-active-help"
                        />
                        <span>
                            <strong>{t('activeStatus')}</strong>
                            <small id="role-active-help">{t('roleActiveDesc')}</small>
                        </span>
                    </label>
                    <p className="role-access-help">{t('roleAccessHelp')}</p>
                </section>
                <section className="workspace-panel role-permissions">
                    <div className="operations-section-heading">
                        <div>
                            <h2>{t('permissionsTitle')}</h2>
                            <p>{t('permissionGroupsHelp')}</p>
                        </div>
                        <span className="operations-badge" role="status">
                            {formData.permissions.length} {t('selected')}
                        </span>
                    </div>
                    <label className="operations-search">
                        <Search size={17} aria-hidden="true" />
                        <span className="sr-only">{t('searchPermissions')}</span>
                        <input
                            type="search"
                            value={permissionSearch}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') event.preventDefault();
                            }}
                            onChange={(e) => setPermissionSearch(e.target.value)}
                            placeholder={t('searchPermissions')}
                        />
                    </label>
                    <div className="role-groups">
                        {visibleGroups.map((group) => {
                            const originalGroup = permissionsData?.permissions.find(
                                (item) => item.category === group.category,
                            );
                            const keys = (originalGroup?.permissions || []).map((p) => p.key);
                            const selectedCount = keys.filter((key) =>
                                formData.permissions.includes(key),
                            ).length;
                            const all = keys.length > 0 && selectedCount === keys.length;
                            return (
                                <details
                                    className="role-group"
                                    key={group.category}
                                    open={permissionSearch ? true : undefined}
                                >
                                    <summary>
                                        <span>
                                            {t(group.category, { defaultValue: group.category })}
                                        </span>
                                        <small>
                                            {selectedCount} / {keys.length} {t('selected')}
                                        </small>
                                        <ChevronDown size={16} aria-hidden="true" />
                                    </summary>
                                    <div className="role-group-actions">
                                        <button
                                            type="button"
                                            className="role-group-toggle"
                                            disabled={submitting}
                                            aria-pressed={
                                                all ? true : selectedCount ? 'mixed' : false
                                            }
                                            onClick={() => toggleGroup(keys)}
                                        >
                                            {t(all ? 'clearGroup' : 'selectGroup')}
                                        </button>
                                    </div>
                                    <div className="role-permission-options">
                                        {group.permissions.map((perm) => (
                                            <label key={perm.key}>
                                                <input
                                                    type="checkbox"
                                                    className="workspace-choice"
                                                    disabled={submitting}
                                                    checked={formData.permissions.includes(
                                                        perm.key,
                                                    )}
                                                    onChange={() => togglePermission(perm.key)}
                                                />
                                                <span>
                                                    <strong>
                                                        {t(`permissions.${perm.key}.name`, {
                                                            defaultValue: perm.name,
                                                        })}
                                                    </strong>
                                                    <small>
                                                        {t(`permissions.${perm.key}.description`, {
                                                            defaultValue: perm.description || '',
                                                        })}
                                                    </small>
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                </details>
                            );
                        })}
                        {!visibleGroups.length && (
                            <div className="operations-empty" role="status">
                                <p>
                                    {t(
                                        permissionSearch
                                            ? 'noMatchingPermissions'
                                            : 'noPermissionsFound',
                                    )}
                                </p>
                                {permissionSearch && (
                                    <button
                                        type="button"
                                        className="workspace-button workspace-button-secondary"
                                        onClick={() => setPermissionSearch('')}
                                    >
                                        {t('clearSearch')}
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </form>
    );
};
export default RoleForm;
