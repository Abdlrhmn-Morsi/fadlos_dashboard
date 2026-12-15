import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';
import WorkspaceTableScroll from '../../../components/ui/WorkspaceTableScroll';

export default function DriverRelationshipHistory({ drivers }: { drivers: any[] }) {
    const { t } = useTranslation(['delivery', 'common']);
    const { isRTL } = useLanguage();
    const date = (value?: string) => value ? new Date(value).toLocaleDateString(isRTL ? 'ar-EG' : 'en-GB', { numberingSystem: 'latn', day: 'numeric', month: 'short', year: 'numeric' }) : '—';
    return <div className="workspace-panel overflow-hidden"><WorkspaceTableScroll>
        <table className="workspace-table w-full text-start"><caption className="sr-only">{t('drivers.history.title')}</caption>
            <thead><tr>{['workflow.driver', 'workflow.workPeriod', 'workflow.departure'].map((key) => <th key={key} scope="col" className="text-start p-4">{t(key)}</th>)}</tr></thead>
            <tbody>{drivers.length ? drivers.map((driver) => <tr key={driver.historyId || driver.id}>
                <th scope="row" className="text-start p-4"><Link className="text-primary font-semibold inline-flex min-h-11 items-center" to={`/delivery-drivers/${driver.id}`}>{driver.name || t('drivers.unknown_driver')}</Link><p className="text-sm font-normal text-[var(--dash-muted)]">{t(driver.driverTypeSnapshot === 'STORE_DRIVER' ? 'workflow.dedicated' : 'workflow.freelancer')}</p></th>
                <td className="p-4"><div>{t('workflow.joined')} {date(driver.joinedAt)}</div><div className="text-[var(--dash-muted)]">{t('workflow.left')} {date(driver.removedAt)}</div></td>
                <td className="p-4"><p>{t(driver.departureKind === 'LEFT' ? 'workflow.driverLeft' : 'workflow.storeRemoved')}</p>{driver.resignationReason && <p className="mt-1 text-sm text-[var(--dash-muted)] break-words">{driver.resignationReason}</p>}</td>
            </tr>) : <tr><td colSpan={3} className="p-8 text-center text-[var(--dash-muted)]">{t('workflow.noHistory')}</td></tr>}</tbody>
        </table>
    </WorkspaceTableScroll></div>;
}
