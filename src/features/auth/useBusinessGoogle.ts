import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { useNotification } from '../notification/context/NotificationContext';
import authApi, { type BusinessGoogleResponse } from './api/auth.api';
import { getPortal, portalAllowsRole } from '../../portal';
import {
    rememberGoogleRegistration,
    type GoogleRegistration,
} from './google-registration';
import { authError } from './auth.utils';
export function useBusinessGoogle(
    onRegistration?: (draft: GoogleRegistration) => void,
) {
    const navigate = useNavigate();
    const { t } = useTranslation('auth');
    const { login } = useAuth();
    const { loginOneSignal } = useNotification();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string>();
    const busy = useRef(false);
    const complete = async (response: BusinessGoogleResponse) => {
        if (
            response.requiresRegistration &&
            response.registrationToken &&
            response.googleProfile
        ) {
            const draft = {
                registrationToken: response.registrationToken,
                googleProfile: response.googleProfile,
            };
            if (onRegistration) onRegistration(draft);
            else {
                rememberGoogleRegistration(draft);
                navigate('/register');
            }
            return;
        }
        if (
            !response.user ||
            !portalAllowsRole('business', response.user.role) ||
            response.user.role !== 'store_owner'
        )
            throw new Error(t('invalidCredentials'));
        if (response.requiresVerification) {
            if (!response.verificationToken)
                throw new Error(t('googleSignInFailed'));
            navigate('/verify-email', {
                state: { token: response.verificationToken },
            });
            return;
        }
        await login(response.user);
        if (response.user.id)
            void Promise.resolve(loginOneSignal(response.user.id)).catch(
                () => {},
            );
        navigate('/', { replace: true });
    };
    const signIn = async (idToken: string) => {
        if (busy.current || getPortal() !== 'business') return;
        busy.current = true;
        setLoading(true);
        setError(undefined);
        try {
            await complete(await authApi.googleBusiness(idToken));
        } catch (error) {
            setError(authError(error, t('googleSignInFailed')));
        } finally {
            busy.current = false;
            setLoading(false);
        }
    };
    return { signIn, complete, loading, error };
}
