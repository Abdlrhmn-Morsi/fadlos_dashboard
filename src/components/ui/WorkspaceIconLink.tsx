import { forwardRef } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
interface IconLinkProps extends LinkProps {
    action?: string;
}
export default forwardRef<HTMLAnchorElement, IconLinkProps>(
    function WorkspaceIconLink(
        { action = 'back', className = '', ...props },
        ref,
    ) {
        const { t } = useTranslation('common');
        return (
            <Link
                {...props}
                ref={ref}
                className={`workspace-icon-button ${className}`}
                aria-label={
                    props['aria-label'] || t(`workspace.actions.${action}`)
                }
            />
        );
    },
);
