import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function DispatchReservationNotice({ canOpenDispatch }: { canOpenDispatch: boolean }) {
    const { t } = useTranslation('orders');
    return <div className="dispatch-reservation-notice">
        <p>{t('dispatch.waitingDriverResponse')}</p>
        {canOpenDispatch && <Link className="workspace-button workspace-button-secondary" to="/orders/dispatch">{t('dispatch.openWorkspace')}</Link>}
    </div>;
}
