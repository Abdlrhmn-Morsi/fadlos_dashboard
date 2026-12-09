import WorkspaceDialog from '../../../components/ui/WorkspaceDialog';
import React, { useState, useEffect } from 'react';
import { X, Save, Loader2, LayoutGrid, Info } from 'lucide-react';
import categoriesApi from '../api/categories.api';
import { toast } from '../../../utils/toast';
import toolsApi from '../../../services/tools.api';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';
import clsx from 'clsx';

interface CategoryFormModalProps {
    category?: any;
    onClose: () => void;
    onSuccess: (savedCategory: any) => void;
}

const CategoryFormModal: React.FC<CategoryFormModalProps> = ({
    category,
    onClose,
    onSuccess,
}) => {
    const { t } = useTranslation(['categories', 'common']);
    const { isRTL } = useLanguage();
    const [submitting, setSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        nameAr: '',
        name: '',
        sort: 0,
        isActive: true,
    });
    const translationRequest = React.useRef(0);

    useEffect(() => {
        if (category) {
            setFormData({
                nameAr: category.nameAr || '',
                name: category.name || '',
                sort: category.sort || 0,
                isActive: category.isActive ?? true,
            });
        }
        return () => { translationRequest.current++; };
    }, [category]);

    const handleTranslate = async (arabicName: string) => {
        if (!arabicName || formData.name) return;
        const request = ++translationRequest.current;
        try {
            const res: any = await toolsApi.translate(arabicName, 'ar', 'en');
            const translated =
                typeof res === 'string' ? res : res.translatedText;
            if (translated && request === translationRequest.current) {
                setFormData((prev) => prev.name || prev.nameAr !== arabicName
                    ? prev
                    : { ...prev, name: translated });
                toast.success(t('categoryTranslated'));
            }
        } catch (error) {
            console.error('Translation error', error);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);

        try {
            let response;
            if (category) {
                response = await categoriesApi.updateCategory(
                    category.id,
                    formData,
                );
            } else {
                response = await categoriesApi.createCategory(formData);
            }

            // Extract the category from response (handle both { data: category } and direct category)
            const savedCategory = response.data || response;

            onSuccess(savedCategory);
        } catch (err: any) {
            console.error('Failed to save category', err);
            toast.error(
                err.response?.data?.message ||
                    'Failed to save category. Please try again.',
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <WorkspaceDialog
            isOpen={true}
            onClose={onClose}
            title={<>{category ? t('editCategory') : t('createNewCategory')}</>}
            width="512px"
        >
            {/* Modal Header */}

            <form
                onSubmit={handleSubmit}
                className="workspace-form p-6 space-y-6"
                dir={isRTL ? 'rtl' : 'ltr'}
            >
                <div className="space-y-4">
                    <div className="space-y-2">
                        <div className="flex justify-between">
                            <label className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500">
                                {t('categoryNameAr')}{' '}
                                <span className="text-rose-500">*</span>
                            </label>
                            <span className="text-xs text-slate-500">
                                {formData.nameAr.length}/50
                            </span>
                        </div>
                        <input
                            type="text"
                            required
                            maxLength={50}
                            className="workspace-input w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all placeholder:text-slate-500"
                            placeholder={t('placeholderNameAr')}
                            value={formData.nameAr}
                            onChange={(e) => {
                                translationRequest.current++;
                                setFormData({
                                    ...formData,
                                    nameAr: e.target.value,
                                });
                            }}
                            onBlur={(e) => handleTranslate(e.target.value)}
                            aria-label={String(t('categoryNameAr'))}
                        />
                    </div>

                    <div className="space-y-2">
                        <div className="flex justify-between">
                            <label className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500">
                                {t('categoryNameEn')}{' '}
                                <span className="text-rose-500">*</span>
                            </label>
                            <span className="text-xs text-slate-500">
                                {formData.name.length}/50
                            </span>
                        </div>
                        <input
                            type="text"
                            required
                            maxLength={50}
                            className="workspace-input w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all placeholder:text-slate-500"
                            placeholder={t('placeholderNameEn')}
                            value={formData.name}
                            onChange={(e) => {
                                translationRequest.current++;
                                setFormData({
                                    ...formData,
                                    name: e.target.value,
                                });
                            }}
                            aria-label={String(t('categoryNameEn'))}
                        />
                    </div>

                    {/* Sort Order & Active Status Row */}
                    <div className="flex items-start gap-6">
                        <div className="flex-1 space-y-2">
                            <label
                                className="workspace-label flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-500"
                                htmlFor="field-categoryformmodal-1"
                            >
                                {t('sortOrder')}
                                <div className="group relative">
                                    <Info
                                        size={14}
                                        className="text-slate-500 cursor-help"
                                    />
                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-slate-800 text-white text-xs rounded shadow-none opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                                        {t('sortOrderInfo')}
                                    </div>
                                </div>
                            </label>
                            <input
                                type="number"
                                className="workspace-input w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all"
                                value={formData.sort}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        sort: parseInt(e.target.value) || 0,
                                    })
                                }
                                id="field-categoryformmodal-1"
                                aria-label={String(
                                    [t('sortOrder'), t('sortOrderInfo')]
                                        .filter(Boolean)
                                        .join(' '),
                                )}
                            />
                        </div>

                        <div className="flex-1 space-y-2">
                            <label className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500">
                                {t('status')}
                            </label>
                            <label className="workspace-label relative flex items-start p-3 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                <div className="flex items-center h-5">
                                    <input
                                        type="checkbox"
                                        className="workspace-choice w-4 h-4 text-primary border-slate-300 rounded focus:ring-primary/20 dark:bg-slate-700 dark:border-slate-600"
                                        checked={formData.isActive}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                isActive: e.target.checked,
                                            })
                                        }
                                        aria-label={String(
                                            [t('active'), t('inactive')]
                                                .filter(Boolean)
                                                .join(' '),
                                        )}
                                    />
                                </div>
                                <div className="text-sm ms-3">
                                    <span
                                        className={`font-medium ${formData.isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}
                                    >
                                        {formData.isActive
                                            ? t('active')
                                            : t('inactive')}
                                    </span>
                                </div>
                            </label>
                        </div>
                    </div>
                </div>

                <div className="workspace-form-actions">
                    <button
                        type="button"
                        onClick={onClose}
                        className="workspace-button flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-500 font-semibold rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                        aria-label={String(t('common:cancel'))}
                    >
                        {t('common:cancel')}
                    </button>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="workspace-button flex-1 px-4 py-2.5 bg-primary text-white font-semibold rounded-lg hover:bg-primary shadow-none shadow-none hover:shadow-none transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                        {submitting ? (
                            <Loader2 size={18} className="animate-spin" />
                        ) : (
                            <Save size={18} />
                        )}
                        <span>
                            {category
                                ? t('saveChanges')
                                : t('createNewCategory')}
                        </span>
                    </button>
                </div>
            </form>
        </WorkspaceDialog>
    );
};

export default CategoryFormModal;
