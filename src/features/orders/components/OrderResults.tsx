import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Package } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';
import OrderStatusBadge from './OrderStatusBadge';
import { formatClock } from '../../../utils/time-format';
interface Place {
    enName?: string;
    arName?: string;
}
export interface OrderSummary {
    id: string;
    orderNumber?: string;
    createdAt: string;
    totalAmount?: number | string;
    total?: number | string;
    status: string;
    client?: { name?: string };
    clientInfo?: { name?: string };
    branch?: {
        town?: Place;
        place?: Place;
        addressEn?: string;
        addressAr?: string;
    };
}
export default function OrderResults({
    orders,
    loading,
}: {
    orders: OrderSummary[];
    loading: boolean;
}) {
    const { t } = useTranslation(['orders', 'common']);
    const { isRTL } = useLanguage();
    const name = (order: OrderSummary) =>
        order.client?.name || order.clientInfo?.name || t('common:guest');
    const number = (order: OrderSummary) =>
        order.orderNumber || order.id.slice(0, 8);
    const branch = (order: OrderSummary) =>
        order.branch
            ? [order.branch.town, order.branch.place]
                  .map((place) =>
                      isRTL
                          ? place?.arName || place?.enName
                          : place?.enName || place?.arName,
                  )
                  .filter(Boolean)
                  .join(' · ')
            : '—';
    const address = (order: OrderSummary) =>
        isRTL
            ? order.branch?.addressAr || order.branch?.addressEn
            : order.branch?.addressEn || order.branch?.addressAr;
    const date = (order: OrderSummary) =>
        new Date(order.createdAt).toLocaleDateString(
            isRTL ? 'ar-EG' : 'en-US',
            { numberingSystem: 'latn', month: 'short', day: 'numeric', year: 'numeric' },
        );
    const timestamp = (order: OrderSummary) => (
        <time dateTime={order.createdAt} className="order-created-at">
            <span>{date(order)}</span>
            <bdi className="order-created-clock">
                {formatClock(order.createdAt, isRTL ? 'ar-EG' : 'en-US')}
            </bdi>
        </time>
    );
    const money = (order: OrderSummary) => (
        <>
            <bdi>
                {Number(order.totalAmount ?? order.total ?? 0).toFixed(2)}
            </bdi>{' '}
            {t('common:currencySymbol')}
        </>
    );
    return (
        <div className="workspace-panel order-list-results" aria-busy={loading}>
            {loading ? <LoadingSkeleton variant="section" /> : !orders.length ? (
                <div className="orders-empty" role="status">
                    <Package size={28} aria-hidden="true" />
                    <h2>{t('noOrdersFound')}</h2>
                    <p>{t('screens.emptyHint')}</p>
                </div>
            ) : (
                <>
                    <div className="orders-desktop">
                        <table className="workspace-table orders-table">
                            <thead>
                                <tr>
                                    {[
                                        'orderNo',
                                        'customer',
                                        'branch',
                                        'date',
                                        'total',
                                        'status',
                                    ].map((label) => (
                                        <th key={label} scope="col">
                                            {t(label)}
                                        </th>
                                    ))}
                                    <th scope="col">
                                        <span className="sr-only">
                                            {t('common:actions')}
                                        </span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.map((order) => (
                                    <tr key={order.id}>
                                        <td>
                                            <Link
                                                className="order-number-link"
                                                to={`/orders/${order.id}`}
                                            >
                                                <bdi>{number(order)}</bdi>
                                            </Link>
                                        </td>
                                        <td>{name(order)}</td>
                                        <td>
                                            <span>{branch(order)}</span>
                                            {address(order) && (
                                                <small>{address(order)}</small>
                                            )}
                                        </td>
                                        <td>
                                            {timestamp(order)}
                                        </td>
                                        <td className="order-amount">
                                            {money(order)}
                                        </td>
                                        <td>
                                            <OrderStatusBadge
                                                status={order.status}
                                            />
                                        </td>
                                        <td>
                                            <Link
                                                className="order-open-link"
                                                to={`/orders/${order.id}`}
                                                aria-label={`${t('viewDetails')} — ${number(order)}`}
                                            >
                                                <ArrowRight
                                                    size={16}
                                                    className={
                                                        isRTL
                                                            ? 'rotate-180'
                                                            : ''
                                                    }
                                                    aria-hidden="true"
                                                />
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <ul className="orders-mobile">
                        {orders.map((order) => (
                            <li key={order.id}>
                                <Link
                                    className="order-mobile-card"
                                    to={`/orders/${order.id}`}
                                >
                                    <span className="order-mobile-top">
                                        <bdi className="order-number-link">
                                            {number(order)}
                                        </bdi>
                                        <OrderStatusBadge
                                            status={order.status}
                                        />
                                    </span>
                                    <strong>{name(order)}</strong>
                                    <span className="order-mobile-branch">
                                        <MapPin size={14} aria-hidden="true" />
                                        <span>
                                            {branch(order)}
                                            {address(order) && (
                                                <small>{address(order)}</small>
                                            )}
                                        </span>
                                    </span>
                                    <span className="order-mobile-bottom">
                                        {timestamp(order)}
                                        <strong>{money(order)}</strong>
                                        <ArrowRight
                                            size={16}
                                            className={
                                                isRTL ? 'rotate-180' : ''
                                            }
                                            aria-hidden="true"
                                        />
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </div>
    );
}
