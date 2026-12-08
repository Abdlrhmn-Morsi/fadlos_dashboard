import {
    ArrowDown,
    ArrowUp,
    Clock,
    DollarSign,
    Megaphone,
    Package,
    RefreshCw,
    Search,
    ShoppingBag,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { FormEvent } from 'react';
import './clients.css';

interface ClientToolbarProps {
    total: number;
    search: string;
    onSearchChange: (value: string) => void;
    onSearch: (event: FormEvent) => void;
    sortBy: string;
    order: 'ASC' | 'DESC';
    onSort: (field: string) => void;
    syncing: boolean;
    onSync: () => void;
    canViewHistory: boolean;
    canSend: boolean;
    onHistory: () => void;
    onSend: () => void;
}

export default function ClientToolbar(props: ClientToolbarProps) {
    const { t } = useTranslation(['clients', 'common', 'subscriptions']);
    const sorts = [
        {
            field: 'totalSpent',
            label: 'highestSpenders',
            hint: 'sortByTotalSpent',
            Icon: DollarSign,
        },
        {
            field: 'totalOrders',
            label: 'mostActive',
            hint: 'sortByTotalOrders',
            Icon: ShoppingBag,
        },
        {
            field: 'deliveredOrders',
            label: 'mostDelivered',
            hint: 'sortByDeliveredOrders',
            Icon: Package,
        },
    ];
    return (
        <>
            <header className="clients-header">
                <div className="clients-heading">
                    <div className="clients-title-row">
                        <h1 className="workspace-page-title">{t('title')}</h1>
                        <span className="clients-results">
                            {props.total} {t('common:results')}
                        </span>
                    </div>
                    <p>{t('subtitle')}</p>
                </div>
                <div className="clients-actions">
                    <button
                        type="button"
                        onClick={props.onSync}
                        disabled={props.syncing}
                        aria-busy={props.syncing}
                        className="workspace-button workspace-button-secondary"
                    >
                        <RefreshCw
                            size={16}
                            className={props.syncing ? 'animate-spin' : ''}
                            aria-hidden="true"
                        />
                        {t(props.syncing ? 'syncingClients' : 'syncStats')}
                    </button>
                    {props.canViewHistory && (
                        <button
                            type="button"
                            onClick={props.onHistory}
                            className="workspace-button workspace-button-secondary"
                        >
                            <Clock size={16} aria-hidden="true" />
                            {t('subscriptions:promotions.history')}
                        </button>
                    )}
                    {props.canSend && (
                        <button
                            type="button"
                            onClick={props.onSend}
                            className="workspace-button workspace-button-primary"
                        >
                            <Megaphone size={16} aria-hidden="true" />
                            {t('subscriptions:promotions.send')}
                        </button>
                    )}
                </div>
            </header>
            <div className="workspace-panel clients-toolbar">
                <form
                    onSubmit={props.onSearch}
                    className="clients-search"
                    role="search"
                >
                    <Search size={18} aria-hidden="true" />
                    <input
                        className="workspace-input"
                        type="search"
                        value={props.search}
                        onChange={(event) =>
                            props.onSearchChange(event.target.value)
                        }
                        placeholder={t('searchPlaceholder')}
                        aria-label={t('searchPlaceholder')}
                    />
                </form>
                <div
                    className="clients-sort"
                    role="group"
                    aria-label={t('sortClients')}
                >
                    <span className="clients-sort-label">{t('sortBy')}</span>
                    <div className="clients-sort-options">
                        {sorts.map(({ field, label, hint, Icon }) => {
                            const selected = props.sortBy === field;
                            const Direction =
                                props.order === 'DESC' ? ArrowDown : ArrowUp;
                            return (
                                <button
                                    key={field}
                                    type="button"
                                    className="clients-sort-button"
                                    aria-pressed={selected}
                                    onClick={() => props.onSort(field)}
                                    title={t(hint)}
                                >
                                    <Icon size={16} aria-hidden="true" />
                                    {t(label)}
                                    {selected && (
                                        <>
                                            <Direction
                                                size={14}
                                                aria-hidden="true"
                                            />
                                            <span className="sr-only">
                                                {t(
                                                    props.order === 'DESC'
                                                        ? 'descending'
                                                        : 'ascending',
                                                )}
                                            </span>
                                        </>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </>
    );
}
