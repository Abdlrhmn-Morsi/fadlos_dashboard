import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useTranslation } from 'react-i18next';
interface PaginationProps {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    isLoading?: boolean;
    alwaysVisible?: boolean;
    ariaLabel?: string;
}
export function Pagination({
    currentPage,
    totalPages,
    onPageChange,
    isLoading = false,
    alwaysVisible = false,
    ariaLabel,
}: PaginationProps) {
    const { isRTL } = useLanguage();
    const { t } = useTranslation('common');
    if (totalPages <= 1 && !alwaysVisible) return null;
    totalPages = Math.max(1, totalPages);
    const count = Math.min(5, totalPages);
    const start = Math.max(
        1,
        Math.min(currentPage - 2, totalPages - count + 1),
    );
    const Prev = isRTL ? ChevronRight : ChevronLeft;
    const Next = isRTL ? ChevronLeft : ChevronRight;
    const First = isRTL ? ChevronsRight : ChevronsLeft;
    const Last = isRTL ? ChevronsLeft : ChevronsRight;
    return (
        <nav
            className="workspace-pagination"
            aria-label={ariaLabel || t('workspace.pagination')}
        >
            <button
                type="button"
                onClick={() => onPageChange(1)}
                disabled={currentPage === 1 || isLoading}
                aria-label={t('pagination.first', {
                    defaultValue: 'First page',
                })}
            >
                <First size={16} />
            </button>
            <button
                type="button"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1 || isLoading}
                aria-label={t('pagination.previous', {
                    defaultValue: 'Previous page',
                })}
            >
                <Prev size={16} />
            </button>
            {Array.from({ length: count }, (_, index) => index + start).map(
                (page) => (
                    <button
                        type="button"
                        key={page}
                        onClick={() => onPageChange(page)}
                        disabled={isLoading}
                        aria-current={currentPage === page ? 'page' : undefined}
                        aria-label={t('workspace.page', { number: page })}
                    >
                        {page}
                    </button>
                ),
            )}
            <button
                type="button"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages || isLoading}
                aria-label={t('pagination.next', { defaultValue: 'Next page' })}
            >
                <Next size={16} />
            </button>
            <button
                type="button"
                onClick={() => onPageChange(totalPages)}
                disabled={currentPage === totalPages || isLoading}
                aria-label={t('pagination.last', { defaultValue: 'Last page' })}
            >
                <Last size={16} />
            </button>
        </nav>
    );
}
export default Pagination;
