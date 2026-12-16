import {
    ArrowRight,
    CheckCircle2,
    Search,
    ShieldAlert,
    Truck,
    User,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';
import BatchPagination from './BatchPagination';
import BatchFilter from './BatchFilter';
import type { BatchDriver, BatchMeta } from '../batch-assignment';

export default function BatchDriverPanel({
    drivers,
    suggestedId,
    meta,
    page,
    onPage,
    search,
    onSearch,
    town,
    onTown,
    place,
    onPlace,
    towns,
    places,
    selectedCount,
    dispatching,
    onDispatch,
    onClear,
}: {
    drivers: BatchDriver[];
    suggestedId?: string;
    meta: BatchMeta | null;
    page: number;
    onPage: (page: number) => void;
    search: string;
    onSearch: (value: string) => void;
    town: string;
    onTown: (value: string) => void;
    place: string;
    onPlace: (value: string) => void;
    towns: string[];
    places: string[];
    selectedCount: number;
    dispatching: boolean;
    onDispatch: (id: string, name: string) => void;
    onClear: () => void;
}) {
    const { t } = useTranslation(['orders', 'common']);
    const { isRTL } = useLanguage();
    return (
        <aside
            className="workspace-panel batch-driver-panel"
            aria-labelledby="batch-driver-heading"
        >
            <header className="batch-panel-heading">
                <div>
                    <h2 id="batch-driver-heading">
                        <Truck size={18} aria-hidden="true" />
                        {t('driverQueue')}
                        <span className="batch-count">
                            {meta?.total || drivers.length}
                        </span>
                    </h2>
                    <p>{t('batch.driverHint')}</p>
                </div>
            </header>
            <div className="batch-selection" aria-live="polite">
                <span>
                    <CheckCircle2 size={16} aria-hidden="true" />
                    {t('selectedOrders', { count: selectedCount })}
                </span>
                {selectedCount > 0 && (
                    <button type="button" onClick={onClear}>
                        {t('common:deselect_all')}
                    </button>
                )}
            </div>
            <div className="batch-panel-filters">
                <div className="batch-search">
                    <Search size={16} aria-hidden="true" />
                    <input
                        className="workspace-input"
                        type="search"
                        value={search}
                        onChange={(event) => onSearch(event.target.value)}
                        placeholder={t('searchDriverPlaceholder')}
                        aria-label={t('searchDriverPlaceholder')}
                    />
                </div>
                <div className="batch-filter-row">
                    <BatchFilter
                        value={town}
                        onChange={onTown}
                        label={t('common:allTowns')}
                        options={towns}
                    />
                    <BatchFilter
                        value={place}
                        onChange={onPlace}
                        label={t('common:allPlaces')}
                        options={places}
                    />
                </div>
            </div>
            <div className="batch-driver-list">
                {!drivers.length ? (
                    <div className="batch-empty">
                        <User size={28} aria-hidden="true" />
                        <p>{t('noDriversFound')}</p>
                    </div>
                ) : (
                    drivers.map((driver, index) => (
                        <article
                            key={driver.id}
                            className="batch-driver"
                            data-suggested={driver.id === suggestedId}
                        >
                            <div className="batch-driver-heading">
                                <span
                                    className="batch-avatar"
                                    aria-hidden="true"
                                >
                                    {driver.avatarUrl ? (
                                        <img src={driver.avatarUrl} alt="" />
                                    ) : (
                                        (driver.name || '?')[0].toUpperCase()
                                    )}
                                </span>
                                <div>
                                    <h3>{driver.name}</h3>
                                    <span className="batch-driver-position">
                                        {driver.id === suggestedId
                                            ? t('nextInQueue')
                                            : t('queuePosition', {
                                                  position:
                                                      (page - 1) * 10 +
                                                      index +
                                                      1,
                                              })}
                                    </span>
                                </div>
                            </div>
                            <div className="batch-driver-meta">
                                <span>
                                    {driver.activeOrdersCount || 0}{' '}
                                    {t('activeTasks')}
                                </span>
                                <span>
                                    {driver.todayOrdersCount || 0} {t('today')}
                                </span>
                                {(driver.isBusy ||
                                    (driver.activeOrdersCount || 0) > 0) && (
                                    <span>{t('dispatch.activeWork')}</span>
                                )}
                            </div>
                            {driver.isOverLimit && (
                                <p className="batch-driver-warning">
                                    <ShieldAlert size={14} aria-hidden="true" />
                                    {t('common:notAvailableInPlan')}
                                </p>
                            )}
                            <button
                                type="button"
                                className="workspace-button workspace-button-primary batch-dispatch"
                                disabled={
                                    dispatching ||
                                    selectedCount === 0 ||
                                    driver.isOverLimit
                                }
                                onClick={() =>
                                    onDispatch(driver.id, driver.name)
                                }
                            >
                                {dispatching
                                    ? t('common:loading')
                                    : t('dispatchToDriver', {
                                          name: driver.name,
                                      })}
                                <ArrowRight
                                    size={16}
                                    className={isRTL ? 'rotate-180' : ''}
                                    aria-hidden="true"
                                />
                            </button>
                        </article>
                    ))
                )}
            </div>
            {meta && meta.totalPages > 1 && (
                <BatchPagination
                    label={t('driverQueue')}
                    page={page}
                    totalPages={meta.totalPages}
                    onPrevious={() => onPage(Math.max(1, page - 1))}
                    onNext={() => onPage(Math.min(meta.totalPages, page + 1))}
                />
            )}
        </aside>
    );
}
