import type { ReactNode } from 'react';
import WorkspaceDialog from '../ui/WorkspaceDialog';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: ReactNode;
    maxWidth?: string;
    busy?: boolean;
}
export default function Modal({
    isOpen,
    onClose,
    title,
    children,
    maxWidth = '560px',
    busy = false,
}: ModalProps) {
    return (
        <WorkspaceDialog
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            width={maxWidth}
            busy={busy}
        >
            {children}
        </WorkspaceDialog>
    );
}
