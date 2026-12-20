import { useTranslation } from 'react-i18next';
import Pagination from '../../../components/common/Pagination';

export default function DispatchOrderPager({ page, limit, total, totalPages, count, disabled, onPageChange }: {
    page: number; limit: number; total: number; totalPages: number; count: number;
    disabled: boolean; onPageChange: (page: number) => void;
}) {
    const { t } = useTranslation('orders');
    const pages = Math.max(1, totalPages);
    const from = total && count ? (page - 1) * limit + 1 : 0;
    const to = from ? Math.min(total, from + count - 1) : 0;
    return <div className="dispatch-order-pager">
        <span role="status" aria-atomic="true">{t('timeline.resultsRange', { from, to, total })}</span>
        <Pagination alwaysVisible ariaLabel={t('timeline.bottomPages')} currentPage={page} totalPages={pages} isLoading={disabled} onPageChange={onPageChange} />
        <span className="dispatch-page-count">{t('timeline.pageCount', { page, pages })}</span>
    </div>;
}
