import { useTranslation } from 'react-i18next';
import ConfirmationModal from './ui/ConfirmationModal';
interface ConfirmModalProps {
    isOpen: boolean;
    title?: string;
    message: string;
    onConfirm: () => void;
    onCancel: () => void;
}
export function ConfirmModal({ title, ...props }: ConfirmModalProps) {
    const { t } = useTranslation('common');
    return <ConfirmationModal {...props} title={title || t('confirm')} />;
}
