import { Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { historyOrderStatuses, openOrderStatuses, type DispatchOrderFilters as Filters } from './dispatch-order-filters';

export default function DispatchOrderFilters({ filters, search, canSearchCustomer, disabled, onSearch, onChange }: {
    filters: Filters; search: string; canSearchCustomer: boolean; disabled: boolean;
    onSearch: (value: string) => void; onChange: (patch: Partial<Filters>) => void;
}) {
    const { t } = useTranslation('orders');
    const statuses = filters.status === 'history' ? historyOrderStatuses : openOrderStatuses;
    return <section className="workspace-panel dispatch-order-filters" aria-label={t('timeline.searchFilters')}>
        <div className="dispatch-order-filter-grid">
            <label className="workspace-label">{t('timeline.searchLabel')}<span className="dispatch-search-field"><Search size={15} aria-hidden="true" /><input className="workspace-input" type="search" maxLength={100} value={search} disabled={disabled} placeholder={t(canSearchCustomer ? 'timeline.searchCustomer' : 'timeline.searchOrder')} onChange={event => onSearch(event.target.value)} /></span></label>
            <label className="workspace-label">{t('timeline.orderStatusFilter')}<select className="workspace-select" value={filters.orderStatus} disabled={disabled} onChange={event => onChange({ orderStatus: event.target.value })}><option value="">{t('timeline.allStatuses')}</option>{statuses.map(status => <option key={status} value={status}>{t(`timeline.statuses.${status}`)}</option>)}</select></label>
            <label className="workspace-label">{t('timeline.orderDateFilter')}<input className="workspace-input" type="date" dir="ltr" value={filters.placedOn} disabled={disabled} onChange={event => onChange({ placedOn: event.target.value })} /></label>
        </div>
        <p className="dispatch-filter-caption">{t(filters.status === 'history' ? 'timeline.historyHelp' : 'timeline.openHelp')}</p>
    </section>;
}
