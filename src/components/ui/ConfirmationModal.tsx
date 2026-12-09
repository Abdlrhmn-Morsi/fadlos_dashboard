import type { ReactNode } from 'react';
import { AlertTriangle, CircleHelp, LoaderCircle, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import WorkspaceDialog from './WorkspaceDialog';

interface ConfirmationModalProps {
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel: () => void;
    confirmLabel?: string;
    cancelLabel?: string;
    isLoading?: boolean;
    type?: 'danger' | 'warning' | 'info';
    children?: ReactNode;
}
export default function ConfirmationModal({
    isOpen,
    title,
    message,
    onConfirm,
    onCancel,
    confirmLabel,
    cancelLabel,
    isLoading = false,
    type = 'info',
    children,
}: ConfirmationModalProps) {
    const { t } = useTranslation('common');
    const Icon =
        type === 'danger'
            ? Trash2
            : type === 'warning'
              ? AlertTriangle
              : CircleHelp;
    return (
        <WorkspaceDialog
            isOpen={isOpen}
            onClose={onCancel}
            title={title}
            busy={isLoading}
            className="workspace-dialog-feedback"
            width="440px"
            footer={
                <>
                    <button
                        type="button"
                        className="workspace-button workspace-button-secondary"
                        onClick={onCancel}
                        disabled={isLoading}
                    >
                        {cancelLabel || t('cancel')}
                    </button>
                    {confirmLabel !== '' && (
                        <button
                            type="button"
                            className={`workspace-button ${type === 'danger' ? 'workspace-button-danger' : 'workspace-button-primary'}`}
                            onClick={onConfirm}
                            disabled={isLoading}
                        >
                            {isLoading && (
                                <LoaderCircle
                                    size={16}
                                    className="animate-spin"
                                />
                            )}
                            {confirmLabel || t('confirm')}
                        </button>
                    )}
                </>
            }
        >
            <div className={`workspace-dialog-symbol is-${type}`}>
                <Icon size={24} />
            </div>
            <p className="workspace-dialog-message">{message}</p>
            {children}
        </WorkspaceDialog>
    );
}
