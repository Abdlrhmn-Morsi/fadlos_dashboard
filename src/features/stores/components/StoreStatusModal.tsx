import WorkspaceDialog from '../../../components/ui/WorkspaceDialog';
import React, { useState } from 'react';
import {
    X,
    AlertCircle,
    CheckCircle,
    Clock,
    XCircle,
    ShieldAlert,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { updateStoreStatus } from '../api/stores.api';
import { toast } from '../../../utils/toast';
import { useLanguage } from '../../../contexts/LanguageContext';

interface StoreStatusModalProps {
    store: any;
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

const StoreStatusModal: React.FC<StoreStatusModalProps> = ({
    store,
    isOpen,
    onClose,
    onSuccess,
}) => {
    const { t } = useTranslation(['stores', 'common']);
    const { isRTL } = useLanguage();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        status: store?.status?.toLowerCase() || 'pending',
        reason: store?.statusReason || '',
    });

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await updateStoreStatus(store.id, formData);
            toast.success('Store status updated successfully');
            onSuccess();
            onClose();
        } catch (error: any) {
            console.error('Failed to update store status:', error);
            const msg =
                error.response?.data?.message || 'Failed to update status';
            toast.error(Array.isArray(msg) ? msg[0] : msg);
        } finally {
            setLoading(false);
        }
    };

    const statuses = [
        {
            id: 'active',
            label: t('common:active'),
            icon: CheckCircle,
            color: 'text-emerald-500',
            bg: 'bg-emerald-50 dark:bg-emerald-900/20',
        },
        {
            id: 'pending',
            label: t('common:pending'),
            icon: Clock,
            color: 'text-amber-500',
            bg: 'bg-amber-50 dark:bg-amber-900/20',
        },
        {
            id: 'suspended',
            label: t('common:suspended'),
            icon: ShieldAlert,
            color: 'text-rose-500',
            bg: 'bg-rose-50 dark:bg-rose-900/20',
        },
        {
            id: 'inactive',
            label: t('common:inactive'),
            icon: XCircle,
            color: 'text-slate-500',
            bg: 'bg-slate-50 dark:bg-slate-900/20',
        },
    ];

    return (
        <WorkspaceDialog
            isOpen={true}
            onClose={onClose}
            title={<>{t('common:updateStatus')}</>}
            width="448px"
        >
            <form
                onSubmit={handleSubmit}
                className="workspace-form p-6 space-y-6"
            >
                <div className="space-y-3">
                    <label className="workspace-label text-xs font-semibold text-slate-500 dark:text-slate-500   ms-1">
                        {t('common:operationalState')}
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                        {statuses.map((s) => (
                            <button
                                key={s.id}
                                type="button"
                                onClick={() =>
                                    setFormData({ ...formData, status: s.id })
                                }
                                className={
                                    'workspace-button ' +
                                    (`flex items-center gap-3 p-3 border transition-all rounded-lg ${
                                        formData.status === s.id
                                            ? `border-primary ring-4 ring-primary/5 ${s.bg}`
                                            : 'border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 hover:border-slate-200 dark:hover:border-slate-700'
                                    }` || '')
                                }
                                aria-label={String(s.label)}
                            >
                                <s.icon
                                    size={18}
                                    className={
                                        formData.status === s.id
                                            ? 'text-primary'
                                            : s.color
                                    }
                                />
                                <span
                                    className={`text-sm font-semibold ${formData.status === s.id ? 'text-primary' : 'text-slate-600 dark:text-slate-500'}`}
                                >
                                    {s.label}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-3">
                    <div className="flex items-center justify-between ms-1">
                        <label className="workspace-label text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                            {t('common:reasonNotes')}
                        </label>
                        <span className="text-[11px] text-slate-500 font-semibold  tracking-tight">
                            {t('common:optional')}
                        </span>
                    </div>
                    <textarea
                        className="workspace-textarea w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all text-slate-900 dark:text-white text-sm min-h-[120px] resize-none placeholder:text-slate-500"
                        placeholder={t('common:statusReasonPlaceholder')}
                        value={formData.reason}
                        onChange={(e) =>
                            setFormData({ ...formData, reason: e.target.value })
                        }
                        aria-label={String(t('common:reasonNotes'))}
                    />
                    <div className="flex gap-2 p-3 bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/30 rounded-lg">
                        <AlertCircle
                            size={16}
                            className="text-amber-600 shrink-0 mt-0.5"
                        />
                        <p className="text-xs text-amber-700 dark:text-amber-400 font-medium leading-relaxed">
                            {t('common:storeOwnerVisibilityNote')}
                        </p>
                    </div>
                </div>

                <div className="flex gap-3 pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="workspace-button flex-1 py-3 text-sm font-semibold text-slate-600 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors rounded-lg"
                        aria-label={String(t('common:cancel'))}
                    >
                        {t('common:cancel')}
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="workspace-button flex-[2] py-3 bg-primary text-white text-sm font-semibold   hover:bg-primary-hover shadow-none shadow-none transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 rounded-lg"
                    >
                        {loading ? (
                            <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-lg animate-spin" />
                        ) : (
                            t('common:updateStatus')
                        )}
                    </button>
                </div>
            </form>
        </WorkspaceDialog>
    );
};

export default StoreStatusModal;
