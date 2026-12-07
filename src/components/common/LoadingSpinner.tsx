import { LoaderCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
interface LoadingSpinnerProps {
    fullHeight?: boolean;
    size?: 'sm' | 'md' | 'lg';
    text?: string;
    inline?: boolean;
}
export default function LoadingSpinner({
    fullHeight = true,
    size = 'md',
    text,
    inline = false,
}: LoadingSpinnerProps) {
    const { t } = useTranslation('common');
    const label = text || t('workspace.loading');
    const Container = inline ? 'span' : 'div';
    return (
        <Container
            className={`workspace-loading ${inline ? 'is-inline' : fullHeight ? 'is-full-height' : ''}`}
            role="status"
            aria-label={label}
            aria-busy="true"
        >
            <LoaderCircle
                size={size === 'sm' ? 18 : size === 'lg' ? 30 : 24}
                className="animate-spin"
                aria-hidden="true"
            />
            <span>{label}</span>
        </Container>
    );
}
