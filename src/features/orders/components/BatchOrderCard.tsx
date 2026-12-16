import PrepareOrderAction from '../dispatch/PrepareOrderAction';
import { formatClock } from '../../../utils/time-format';
import {
    Check,
    ChevronRight,
    ExternalLink,
    MapPin,
    Package,
    Store,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';
import {
    nextPreparationStage,
    parseBatchAddress,
    preparationStages,
} from '../batch-assignment';
import type { BatchOrder } from '../batch-assignment';
import type { MouseEvent } from 'react';

export default function BatchOrderCard({
    order,
    selected,
    onToggle,
    canUpdate,
    updating,
    onStatus,
    onPrepared,
}: {
    order: BatchOrder;
    onPrepared?: () => void;
    selected: boolean;
    onToggle: () => void;
    canUpdate: boolean;
    updating: boolean;
    onStatus: (event: MouseEvent, orderId: string, status: string) => void;
}) {
    const { t } = useTranslation(['orders', 'dashboard', 'common']);
    const { isRTL } = useLanguage();
    const address = parseBatchAddress(order.deliveryAddress);
    const number = order.orderNumber || order.id.substring(0, 8);
    const name = order.client?.name || order.clientInfo?.name || t('guest');
    const status = order.status.toLowerCase();
    const next = nextPreparationStage(status);
    const current = preparationStages.findIndex((stage) => stage === status);
    const delivery = [
        isRTL
            ? address?.townArName || address?.townEnName
            : address?.townEnName || address?.townArName,
        isRTL
            ? address?.placeArName || address?.placeEnName
            : address?.placeEnName || address?.placeArName,
        address?.addressDetails,
    ]
        .filter(Boolean)
        .join(', ');
    const branch = [order.branch?.town, order.branch?.place]
        .map((part) =>
            isRTL ? part?.arName || part?.enName : part?.enName || part?.arName,
        )
        .filter(Boolean)
        .join(' · ');
    const checkboxId = `batch-order-${order.id}`;
    return (
        <article className="batch-order" data-selected={selected}>
            <div className="batch-order-top">
                <label className="batch-order-select" htmlFor={checkboxId}>
                    <input
                        id={checkboxId}
                        type="checkbox"
                        checked={selected}
                        onChange={onToggle}
                        aria-label={t('batch.selectOrder', { number })}
                    />
                    <bdi>#{number}</bdi>
                </label>
                <Link
                    className="batch-order-open"
                    to={`/orders/${order.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${t('viewDetails')} — ${number}`}
                >
                    <ExternalLink size={16} aria-hidden="true" />
                </Link>
                <span className="batch-status-label">
                    {t(`statusDesc.${status}`)}
                </span>
            </div>
            <label className="batch-order-body" htmlFor={checkboxId}>
                <span className="batch-order-customer">
                    <strong>{name}</strong>
                    <time dateTime={order.createdAt}>
                        {formatClock(order.createdAt, isRTL ? 'ar-EG' : 'en-US')}
                    </time>
                </span>
                {(address?.phone || address?.email) && (
                    <span className="batch-contact">
                        {address.phone && <bdi>{address.phone}</bdi>}
                        {address.email && <bdi>{address.email}</bdi>}
                    </span>
                )}
                {delivery && (
                    <span className="batch-order-location">
                        <MapPin size={14} aria-hidden="true" />
                        <span>{delivery}</span>
                    </span>
                )}
                {branch && (
                    <span className="batch-order-location">
                        <Store size={14} aria-hidden="true" />
                        <span>{branch}</span>
                    </span>
                )}
            </label>
            <dl className="batch-order-money">
                <div>
                    <dt>{t('subtotal')}</dt>
                    <dd>
                        <bdi>{order.subtotal || 0}</bdi> {t('currency')}
                    </dd>
                </div>
                <div>
                    <dt>{t('deliveryFee')}</dt>
                    <dd>
                        <bdi>{order.deliveryFee || 0}</bdi> {t('currency')}
                    </dd>
                </div>
                <div>
                    <dt>{t('total')}</dt>
                    <dd>
                        <bdi>{order.total}</bdi> {t('currency')}
                    </dd>
                </div>
            </dl>
            {!!order.items?.length && (
                <details className="batch-order-items">
                    <summary>
                        <Package size={14} aria-hidden="true" />
                        {t('batch.itemDetails', { count: order.items.length })}
                    </summary>
                    <ul>
                        {order.items.map((item) => (
                            <li key={item.id}>
                                {item.product?.coverImage && (
                                    <img
                                        src={item.product.coverImage}
                                        alt=""
                                        loading="lazy"
                                    />
                                )}
                                <span>
                                    {item.quantity} ×{' '}
                                    {(isRTL && item.product?.nameAr) ||
                                        item.product?.name ||
                                        item.productName}
                                    <small>
                                        {item.price} {t('currency')}{' '}
                                        {t('batch.perUnit')}
                                    </small>
                                </span>
                            </li>
                        ))}
                    </ul>
                </details>
            )}
            <div className="batch-order-progress">
                <ol aria-label={t('batch.orderProgress')}>
                    {preparationStages.map((stage, index) => (
                        <li
                            key={stage}
                            data-current={stage === status}
                            data-complete={current >= index}
                        >
                            <span aria-hidden="true">
                                {current >= index ? (
                                    <Check size={12} />
                                ) : (
                                    index + 1
                                )}
                            </span>
                            {t(`dashboard:status.${stage}`)}
                        </li>
                    ))}
                </ol>
                {canUpdate && onPrepared && <PrepareOrderAction orderId={order.id} status={status} onPrepared={onPrepared} />}
                {next && canUpdate && !(onPrepared && ['pending', 'confirmed'].includes(status)) && (
                    <button
                        type="button"
                        className="workspace-button workspace-button-secondary"
                        disabled={updating}
                        onClick={(event) => onStatus(event, order.id, next)}
                    >
                        {updating
                            ? t('common:loading')
                            : t('batch.advanceTo', {
                                  status: t(`dashboard:status.${next}`),
                              })}
                        <ChevronRight
                            size={14}
                            className={isRTL ? 'rotate-180' : ''}
                            aria-hidden="true"
                        />
                    </button>
                )}
            </div>
        </article>
    );
}
