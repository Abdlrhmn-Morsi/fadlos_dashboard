import type { ReactNode } from 'react';
import {
    CircleCheck,
    AlertTriangle,
    CircleX,
    LoaderCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import WorkspaceDialog from '../ui/WorkspaceDialog';
interface StatusModalProps {
    isOpen: boolean;
    onClose: () => void;
    type?: 'success' | 'error' | 'confirm';
    title: string;
    message: string;
    onConfirm?: () => void;
    confirmText?: string;
    cancelText?: string;
    children?: ReactNode;
    isLoading?: boolean;
}
export default function StatusModal({
    isOpen,
    onClose,
    type = 'success',
    title,
    message,
    onConfirm,
    confirmText,
    cancelText,
    children,
    isLoading = false,
}: StatusModalProps) {
    const { t } = useTranslation('common');
    const Icon =
        type === 'success'
            ? CircleCheck
            : type === 'error'
              ? CircleX
              : AlertTriangle;
    return (
        <WorkspaceDialog
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            className="workspace-dialog-feedback"
            width="440px"
            busy={isLoading}
            footer={
                <>
                    {type === 'confirm' && (
                        <button
                            type="button"
                            className="workspace-button workspace-button-secondary"
                            onClick={onClose}
                            disabled={isLoading}
                        >
                            {cancelText || t('cancel')}
                        </button>
                    )}
                    <button
                        type="button"
                        className={`workspace-button ${type === 'error' ? 'workspace-button-danger' : 'workspace-button-primary'}`}
                        onClick={type === 'confirm' ? onConfirm : onClose}
                        disabled={isLoading}
                    >
                        {isLoading && (
                            <LoaderCircle size={16} className="animate-spin" />
                        )}
                        {confirmText ||
                            t(type === 'confirm' ? 'confirm' : 'close')}
                    </button>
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
