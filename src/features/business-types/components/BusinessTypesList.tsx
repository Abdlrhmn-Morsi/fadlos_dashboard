import BusinessTypeIcon from './BusinessTypeIcon';
import { BUSINESS_TYPE_ICON_ACCEPT, businessTypePayload, validateBusinessTypeIcon } from '../business-type-icon';
import WorkspaceIconButton from '../../../components/ui/WorkspaceIconButton';
import WorkspaceTableScroll from '../../../components/ui/WorkspaceTableScroll';
import React, { useEffect, useState } from 'react';
import { useRecoilState } from 'recoil';
import { Briefcase, Plus, Search, Edit2 } from 'lucide-react';
import {
    getBusinessTypes,
    createBusinessType,
    updateBusinessType,
    toggleBusinessTypeStatus,
} from '../api/business-types.api';
import { useTranslation } from 'react-i18next';
import {
    businessTypesState,
    businessTypesLoadingState,
    businessTypesSearchState,
    businessTypeModalState,
    businessTypeStatusModalState,
} from '../store/business-types.store';
import StatusModal from '../../../components/common/StatusModal';
import Modal from '../../../components/common/Modal';
import { useLanguage } from '../../../contexts/LanguageContext';
import clsx from 'clsx';

const BusinessTypesList = () => {
    const { t } = useTranslation(['businessTypes', 'common']);
    const { isRTL } = useLanguage();
    const [businessTypes, setBusinessTypes] =
        useRecoilState(businessTypesState);
    const [loading, setLoading] = useRecoilState(businessTypesLoadingState);
    const [search, setSearch] = useRecoilState(businessTypesSearchState);
    const [modal, setModal] = useRecoilState(businessTypeModalState);
    const [statusModal, setStatusModal] = useRecoilState(
        businessTypeStatusModalState,
    );

    const [iconFile, setIconFile] = useState<File | null>(null);
    const [iconPreview, setIconPreview] = useState<string | null>(null);
    const [iconError, setIconError] = useState('');
    const [saving, setSaving] = useState(false);
    useEffect(() => {
        if (!modal.isOpen) {
            setIconFile(null);
            setIconError('');
        }
    }, [modal.isOpen]);
    useEffect(() => {
        if (!iconFile) { setIconPreview(null); return; }
        const url = URL.createObjectURL(iconFile);
        setIconPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [iconFile]);

    const openStatus = (
        type: 'success' | 'error' | 'confirm',
        title: string,
        message: string,
        onConfirm?: () => void,
    ) => {
        setStatusModal({ isOpen: true, type, title, message, onConfirm });
    };

    const closeStatus = () => {
        setStatusModal((prev: any) => ({ ...prev, isOpen: false }));
    };

    const fetchBusinessTypes = async () => {
        setLoading(true);
        try {
            const data = await getBusinessTypes();
            setBusinessTypes(data);
        } catch (error) {
            console.error('Failed to fetch business types:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBusinessTypes();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (saving) return;
        setSaving(true);
        try {
            const payload = businessTypePayload({
                en_name: modal.currentType.en_name,
                ar_name: modal.currentType.ar_name,
                // Code is auto-generated in backend
                is_active: modal.currentType.is_active,
            }, iconFile);

            if (modal.isEditing) {
                await updateBusinessType(modal.currentType.id, payload);
            } else {
                await createBusinessType(payload);
            }
            setModal((prev: any) => ({ ...prev, isOpen: false }));
            fetchBusinessTypes();
            openStatus(
                'success',
                t('success'),
                modal.isEditing ? t('updatedSuccess') : t('createdSuccess'),
            );
        } catch (error: any) {
            openStatus(
                'error',
                t('common:error'),
                error.response?.data?.message === 'invalidBusinessTypeIcon'
                    ? t('iconUploadFailed')
                    : error.response?.data?.message || error.message,
            );
        } finally {
            setSaving(false);
        }
    };

    const handleToggleStatus = async (type: any) => {
        try {
            await toggleBusinessTypeStatus(type.id, type.is_active);
            fetchBusinessTypes();
            openStatus(
                'success',
                t('statusUpdated'),
                t('statusUpdateMessage', {
                    status: type.is_active ? t('deactivated') : t('activated'),
                }),
            );
        } catch (error: any) {
            openStatus(
                'error',
                t('updateFailed'),
                error.response?.data?.message || error.message,
            );
        }
    };

    const filteredTypes = businessTypes.filter(
        (type) =>
            (type.en_name?.toLowerCase() || '').includes(
                search.toLowerCase(),
            ) ||
            (type.ar_name || '').includes(search) ||
            (type.code?.toLowerCase() || '').includes(search.toLowerCase()),
    );

    return (
        <div className="list-page-container p-6">
            <div
                className={clsx(
                    'flex flex-col md:flex-row md:items-center justify-between gap-4',
                )}
            >
                <div className={clsx('flex items-center gap-3')}>
                    <div className="p-3 bg-primary-light rounded-lg animate-float">
                        <Briefcase size={24} className="text-primary" />
                    </div>
                    <h1 className="workspace-page-title text-3xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
                        {t('title')}
                    </h1>
                </div>
                <div className={clsx('flex flex-wrap gap-3')}>
                    <div className="relative group">
                        <Search
                            size={18}
                            className={clsx(
                                'absolute top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-primary transition-colors',
                                isRTL ? 'right-4' : 'left-4',
                            )}
                        />
                        <input
                            type="text"
                            placeholder={t('searchPlaceholder')}
                            className={
                                'workspace-input ' +
                                (clsx(
                                    'py-3 w-full md:w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all shadow-none group- text-slate-900 dark:text-slate-100',
                                    isRTL ? 'pr-11 pl-4' : 'pl-11 pr-4',
                                ) || '')
                            }
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            aria-label={t('searchPlaceholder')}
                        />
                    </div>
                    <button
                        className="workspace-button btn btn-primary"
                        onClick={() => {
                            setModal({
                                isOpen: true,
                                isEditing: false,
                                currentType: {
                                    id: '',
                                    en_name: '',
                                    ar_name: '',
                                    code: '',
                                    is_active: true,
                                },
                            });
                        }}
                        aria-label={String(t('newCategory'))}
                    >
                        <Plus size={18} /> {t('newCategory')}
                    </button>
                </div>
            </div>

            <div className="table-container">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-32 gap-6">
                        <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-lg animate-spin" />
                        <div className="text-slate-500 font-semibold   text-xs">
                            {t('classifying')}
                        </div>
                    </div>
                ) : (
                    <WorkspaceTableScroll className="overflow-x-auto custom-scrollbar">
                        <table
                            className={
                                'workspace-table ' +
                                (clsx('w-full border-collapse') || '')
                            }
                        >
                            <thead>
                                <tr className="bg-slate-50/80 dark:bg-slate-800/80">
                                    <th className="table-header-cell">
                                        {t('industryEn')}
                                    </th>
                                    <th className="table-header-cell">
                                        {t('industryAr')}
                                    </th>
                                    <th className="table-header-cell">
                                        {t('systemCode')}
                                    </th>
                                    <th className="table-header-cell">
                                        {t('lifecycle')}
                                    </th>
                                    <th
                                        className={clsx(
                                            'table-header-cell text-end',
                                        )}
                                    >
                                        {t('governance')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                                {filteredTypes.length > 0 ? (
                                    filteredTypes.map((type: any) => (
                                        <tr
                                            key={type.id}
                                            className="table-row group"
                                        >
                                            <td className="table-cell">
                                                <div className="flex items-center gap-3 text-[15px] font-semibold text-slate-900 dark:text-slate-100 group-hover:text-primary transition-colors">
                                                    <BusinessTypeIcon icon={type.icon} />
                                                    {type.en_name}
                                                </div>
                                            </td>
                                            <td className="table-cell">
                                                <div className="text-sm text-slate-600 dark:text-slate-500 font-semibold">
                                                    {type.ar_name}
                                                </div>
                                            </td>
                                            <td className="table-cell">
                                                <code className="px-3 py-1 bg-slate-900 border border-slate-700 text-primary-light rounded-lg text-[11px] font-semibold  ">
                                                    {type.code}
                                                </code>
                                            </td>
                                            <td className="table-cell">
                                                <button
                                                    onClick={() =>
                                                        handleToggleStatus(type)
                                                    }
                                                    className={
                                                        'workspace-button ' +
                                                        (clsx(
                                                            'inline-flex items-center gap-2 px-3 py-1 rounded-lg text-[11px] font-semibold   transition-all',
                                                            type.is_active
                                                                ? 'bg-emerald-50 text-emerald-600 shadow-none shadow-none ring-1 ring-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:ring-emerald-900'
                                                                : 'bg-slate-50 text-slate-500 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-500 dark:ring-slate-700',
                                                        ) || '')
                                                    }
                                                >
                                                    <div
                                                        className={`w-1.5 h-1.5 rounded-full ${type.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}
                                                    />
                                                    {type.is_active
                                                        ? t('active')
                                                        : t('locked')}
                                                </button>
                                            </td>
                                            <td
                                                className={clsx(
                                                    'table-cell text-end',
                                                )}
                                            >
                                                <WorkspaceIconButton
                                                    className="workspace-icon-button p-3 text-slate-500 hover:text-primary hover:bg-primary-light rounded-lg transition-all active:scale-90"
                                                    onClick={() => {
                                                        setModal({
                                                            isOpen: true,
                                                            isEditing: true,
                                                            currentType: type,
                                                        });
                                                    }}
                                                    action="edit"
                                                >
                                                    <Edit2 size={18} />
                                                </WorkspaceIconButton>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="text-center py-32"
                                        >
                                            <div className="flex flex-col items-center gap-3">
                                                <Briefcase
                                                    size={48}
                                                    className="text-slate-200"
                                                />
                                                <div className="text-slate-500 font-semibold text-sm tracking-tight italic">
                                                    {t('noTypesFound')}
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

            <Modal
                isOpen={modal.isOpen}
                busy={saving}
                onClose={() => {
                    if (!saving) setModal((prev: any) => ({ ...prev, isOpen: false }));
                }}
                title={
                    modal.isEditing
                        ? t('sectorOptimization')
                        : t('sectorIntegration')
                }
            >
                <form
                    onSubmit={handleSubmit}
                    className="workspace-form space-y-8"
                >
                    <div className="space-y-3">
                        <label className="workspace-label" htmlFor="business-type-icon-file">{t('iconLabel')}</label>
                        <p id="business-type-icon-help" className="text-xs text-slate-500">{t('iconHelp')}</p>
                        <input
                            disabled={saving}
                            id="business-type-icon-file"
                            className="workspace-file business-type-icon-input w-full max-w-full"
                            type="file"
                            accept={BUSINESS_TYPE_ICON_ACCEPT}
                            aria-describedby="business-type-icon-help business-type-icon-error"
                            aria-invalid={!!iconError}
                            onChange={e => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const error = validateBusinessTypeIcon(file);
                                if (error) { setIconError(error); e.target.value = ''; return; }
                                setIconError('');
                                setIconFile(file);
                            }}
                        />
                        <BusinessTypeIcon icon={iconPreview || modal.currentType.icon} className="h-16 w-16" />
                        <p id="business-type-icon-error" role="alert" className="text-sm text-rose-700 dark:text-rose-300">{iconError ? t(iconError) : ''}</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                            <label
                                className={
                                    'workspace-label ' +
                                    (clsx(
                                        'text-xs font-semibold text-slate-500   block mb-1',
                                    ) || '')
                                }
                                htmlFor="field-businesstypeslist-1"
                            >
                                {t('identityEn')}
                            </label>
                            <input
                            disabled={saving}
                                type="text"
                                value={modal.currentType.en_name}
                                onChange={(e) =>
                                    setModal({
                                        ...modal,
                                        currentType: {
                                            ...modal.currentType,
                                            en_name: e.target.value,
                                        },
                                    })
                                }
                                required
                                placeholder={t('placeholderEn')}
                                className={
                                    'workspace-input w-full ' +
                                    (clsx(
                                        'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100',
                                    ) || '')
                                }
                                id="field-businesstypeslist-1"
                                aria-label={String(t('identityEn'))}
                            />
                        </div>
                        <div className="space-y-3">
                            <label
                                className={
                                    'workspace-label ' +
                                    (clsx(
                                        'text-xs font-semibold text-slate-500   block mb-1',
                                    ) || '')
                                }
                                htmlFor="field-businesstypeslist-2"
                            >
                                {t('identityAr')}
                            </label>
                            <input
                            disabled={saving}
                                type="text"
                                value={modal.currentType.ar_name}
                                onChange={(e) =>
                                    setModal({
                                        ...modal,
                                        currentType: {
                                            ...modal.currentType,
                                            ar_name: e.target.value,
                                        },
                                    })
                                }
                                required
                                placeholder={t('placeholderAr')}
                                className={
                                    'workspace-input w-full ' +
                                    (clsx(
                                        'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100',
                                    ) || '')
                                }
                                id="field-businesstypeslist-2"
                                aria-label={String(t('identityAr'))}
                            />
                        </div>
                    </div>
                    {!modal.isEditing && (
                        <div className="space-y-3">
                            <label
                                className={
                                    'workspace-label ' +
                                    (clsx(
                                        'text-xs font-semibold text-slate-500   block mb-1',
                                    ) || '')
                                }
                            >
                                {t('systemCode')}
                            </label>
                            <div
                                className={clsx(
                                    'px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 dark:text-slate-500 font-mono text-sm',
                                )}
                            >
                                {modal.currentType.en_name
                                    ?.toLowerCase()
                                    .replace(/[^a-z0-9]+/g, '_')
                                    .replace(/^_+|_+$/g, '') ||
                                    t('codePlaceholder')}
                            </div>
                            <p
                                className={clsx(
                                    'text-[11px] font-semibold text-slate-500  tracking-tight block mt-1',
                                )}
                            >
                                {t('codeWarning')}
                            </p>
                        </div>
                    )}
                    <div
                        className={clsx(
                            'flex items-center gap-4 bg-slate-50/50 dark:bg-slate-800/50 p-5 rounded-lg border border-slate-100 dark:border-slate-700 transition-all hover:bg-slate-50 dark:hover:bg-slate-800',
                        )}
                    >
                        <input
                            disabled={saving}
                            type="checkbox"
                            checked={modal.currentType.is_active}
                            onChange={(e) =>
                                setModal({
                                    ...modal,
                                    currentType: {
                                        ...modal.currentType,
                                        is_active: e.target.checked,
                                    },
                                })
                            }
                            id="type-active"
                            className="workspace-choice w-6 h-6 rounded-lg border-slate-300 dark:border-slate-600 text-primary shadow-none"
                            aria-label={String(t('operationalAuthorization'))}
                        />
                        <label
                            htmlFor="type-active"
                            className="workspace-label text-sm font-semibold text-slate-700 dark:text-slate-500 cursor-pointer select-none"
                        >
                            {t('operationalAuthorization')}
                        </label>
                    </div>
                    <div
                        className={clsx(
                            'flex items-center gap-3 pt-4 justify-end',
                        )}
                    >
                        <button
                            disabled={saving}
                            type="button"
                            className="workspace-button btn btn-secondary"
                            onClick={() =>
                                setModal((prev: any) => ({
                                    ...prev,
                                    isOpen: false,
                                }))
                            }
                            aria-label={String(t('common:cancel'))}
                        >
                            {t('common:cancel')}
                        </button>
                        <button
                            disabled={saving}
                            type="submit"
                            className="workspace-button btn btn-primary"
                        >
                            {saving ? t('savingIcon') : modal.isEditing
                                ? t('common:update')
                                : t('common:create')}
                        </button>
                    </div>
                </form>
            </Modal>

            <StatusModal
                isOpen={statusModal.isOpen}
                onClose={closeStatus}
                type={statusModal.type}
                title={statusModal.title}
                message={statusModal.message}
                onConfirm={statusModal.onConfirm}
            />
        </div>
    );
};

export default BusinessTypesList;
