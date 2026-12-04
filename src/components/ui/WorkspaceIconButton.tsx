import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { useTranslation } from 'react-i18next';
interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    action?: string;
}
const WorkspaceIconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
    function WorkspaceIconButton(
        { action = 'actions', className = '', ...props },
        ref,
    ) {
        const { t } = useTranslation('common');
        return (
            <button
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
export default WorkspaceIconButton;
