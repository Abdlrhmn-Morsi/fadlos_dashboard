import { useTranslation } from 'react-i18next';
import GoogleIdentityButton from '../../auth/GoogleIdentityButton';
export default function GooglePasswordConfirmation({
    onConfirm,
    disabled,
}: {
    onConfirm: (token: string) => void;
    disabled: boolean;
}) {
    const { t } = useTranslation('common');
    return (
        <div className="space-y-3">
            <p>{t('confirmGoogleForPassword')}</p>
            <GoogleIdentityButton
                onCredential={onConfirm}
                disabled={disabled}
            />
        </div>
    );
}
