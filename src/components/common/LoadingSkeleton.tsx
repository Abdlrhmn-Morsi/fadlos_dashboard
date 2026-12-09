import { useTranslation } from 'react-i18next';

interface LoadingSkeletonProps {
    variant?: 'page' | 'section' | 'row' | 'inline';
    rows?: number;
    label?: string;
    className?: string;
}

/** Shared, non-interactive placeholders for content that is still being fetched. */
export default function LoadingSkeleton({ variant = 'page', rows = 4, label, className = '' }: LoadingSkeletonProps) {
    const { t } = useTranslation('common');
    const message = label || t('workspace.loading');
    const Container = variant === 'inline' ? 'span' : 'div';
    const count = Math.min(8, Math.max(1, rows));
    return (
        <Container className={`workspace-skeleton is-${variant} ${className}`} role="status" aria-label={message} aria-busy="true">
            <span className="sr-only">{message}</span>
            {variant === 'inline' ? (
                <span className="skeleton-block skeleton-inline" aria-hidden="true" />
            ) : (
                <div className="skeleton-content" aria-hidden="true">
                    {variant === 'page' && (
                        <>
                            <div className="skeleton-heading">
                                <span className="skeleton-block skeleton-title" />
                                <span className="skeleton-block skeleton-subtitle" />
                            </div>
                            <div className="skeleton-summary">
                                {[0, 1, 2].map(index => <span key={index} className="skeleton-block skeleton-card" />)}
                            </div>
                        </>
                    )}
                    <div className="skeleton-rows">
                        {Array.from({ length: variant === 'row' ? 1 : count }, (_, index) => (
                            <div className="skeleton-row" key={index}>
                                <span className="skeleton-block skeleton-avatar" />
                                <div className="skeleton-copy">
                                    <span className="skeleton-block skeleton-line" />
                                    <span className="skeleton-block skeleton-line is-short" />
                                </div>
                                <span className="skeleton-block skeleton-value" />
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </Container>
    );
}

/** A valid table row, keeping the loading status inside its spanning data cell. */
export function LoadingTableRows({ columns, rows = 4, label }: { columns: number; rows?: number; label?: string }) {
    return <tr><td colSpan={columns} className="skeleton-table-cell"><LoadingSkeleton variant="section" rows={rows} label={label} /></td></tr>;
}
