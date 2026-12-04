import type { HTMLAttributes } from 'react';
import { useTranslation } from 'react-i18next';
export default function WorkspaceTableScroll({
    className = '',
    ...props
}: HTMLAttributes<HTMLDivElement>) {
    const { t } = useTranslation('common');
    return (
        <div
            {...props}
            className={`workspace-table-scroll ${className}`}
            role="region"
            tabIndex={0}
            aria-label={props['aria-label'] || t('workspace.table')}
        />
    );
}
