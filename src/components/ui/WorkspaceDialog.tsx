import { Fragment, type ReactNode } from 'react';
import {
    Dialog,
    DialogBackdrop,
    DialogPanel,
    DialogTitle,
    Transition,
} from '@headlessui/react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../contexts/LanguageContext';

export interface WorkspaceDialogProps {
    isOpen: boolean;
    onClose: () => void;
    title: ReactNode;
    children: ReactNode;
    width?: string;
    busy?: boolean;
    footer?: ReactNode;
    className?: string;
    placement?: 'center' | 'end';
    description?: ReactNode;
    leading?: ReactNode;
}

export default function WorkspaceDialog({
    isOpen,
    onClose,
    title,
    children,
    width = '560px',
    busy = false,
    footer,
    className = '',
    placement = 'center',
    description,
    leading,
}: WorkspaceDialogProps) {
    const { t } = useTranslation('common');
    const { isRTL } = useLanguage();
    return (
        <Transition appear show={isOpen} as={Fragment}>
            <Dialog
                onClose={() => {
                    if (!busy) onClose();
                }}
                className={`workspace-modal ${placement === 'end' ? 'workspace-drawer' : ''}`}
                dir={isRTL ? 'rtl' : 'ltr'}
                onKeyDownCapture={(event) => {
                    if (event.key === 'Escape')
                        event.currentTarget.dataset.instant = 'true';
                }}
            >
                <DialogBackdrop
                    transition
                    className="workspace-modal-backdrop"
                />
                <div className="workspace-modal-viewport">
                    <DialogPanel
                        transition
                        className={`workspace-modal-panel ${className}`}
                        style={{ maxWidth: width }}
                    >
                        <header className="workspace-modal-header">
                            {leading}
                            <div className="workspace-modal-heading">
                                <DialogTitle as="h2">{title}</DialogTitle>
                                {description && <p>{description}</p>}
                            </div>
                            <button
                                type="button"
                                className="workspace-icon-button"
                                onClick={onClose}
                                disabled={busy}
                                aria-label={t('workspace.closeDialog')}
                            >
                                <X size={19} />
                            </button>
                        </header>
                        <div className="workspace-modal-body">{children}</div>
                        {footer && (
                            <footer className="workspace-modal-footer">
                                {footer}
                            </footer>
                        )}
                    </DialogPanel>
                </div>
            </Dialog>
        </Transition>
    );
}
