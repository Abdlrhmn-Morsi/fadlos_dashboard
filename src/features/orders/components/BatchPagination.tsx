import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';
export default function BatchPagination({
    page,
    totalPages,
    onPrevious,
    onNext,
    label,
}: {
    page: number;
    totalPages: number;
    onPrevious: () => void;
    onNext: () => void;
    label: string;
}) {
    const { t } = useTranslation('common');
    const { isRTL } = useLanguage();
    return (
        <nav className="batch-pagination" aria-label={label}>
            <button
                type="button"
                onClick={onPrevious}
                disabled={page <= 1}
                aria-label={t('previous')}
            >
                <ChevronLeft
                    size={18}
                    className={isRTL ? 'rotate-180' : ''}
                    aria-hidden="true"
                />
            </button>
            <span>
                {t('page')} {page} / {Math.max(1, totalPages)}
            </span>
            <button
                type="button"
                onClick={onNext}
                disabled={page >= totalPages}
                aria-label={t('next')}
            >
                <ChevronRight
                    size={18}
                    className={isRTL ? 'rotate-180' : ''}
                    aria-hidden="true"
                />
            </button>
        </nav>
    );
}
