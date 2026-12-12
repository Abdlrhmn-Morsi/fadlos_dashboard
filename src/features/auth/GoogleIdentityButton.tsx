import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

type Credential = { credential?: string };
type GoogleIdentity = {
    initialize: (options: {
        client_id: string;
        callback: (response: Credential) => void;
        auto_select: boolean;
    }) => void;
    renderButton: (
        element: HTMLElement,
        options: {
            type: string;
            theme: string;
            size: string;
            text: string;
            locale: string;
            click_listener: () => void;
        },
    ) => void;
};
declare global {
    interface Window {
        google?: { accounts: { id: GoogleIdentity } };
    }
}
let sdkPromise: Promise<GoogleIdentity> | undefined;
let initialized = false;
let receiveCredential: ((response: Credential) => void) | undefined;
function loadGoogle(locale: string): Promise<GoogleIdentity> {
    if (window.google?.accounts.id)
        return Promise.resolve(window.google.accounts.id);
    if (!sdkPromise) {
        sdkPromise = new Promise<GoogleIdentity>((resolve, reject) => {
            const script = document.createElement('script');
            script.src = `https://accounts.google.com/gsi/client?hl=${locale === 'ar' ? 'ar' : 'en'}`;
            script.async = true;
            const timeout = window.setTimeout(
                () => reject(new Error('Google unavailable')),
                15000,
            );
            script.onload = () => {
                window.clearTimeout(timeout);
                window.google?.accounts.id
                    ? resolve(window.google.accounts.id)
                    : reject(new Error('Google unavailable'));
            };
            script.onerror = () => {
                window.clearTimeout(timeout);
                reject(new Error('Google unavailable'));
            };
            document.head.appendChild(script);
        }).catch((error) => {
            sdkPromise = undefined;
            throw error;
        });
    }
    return sdkPromise;
}

export default function GoogleIdentityButton({
    onCredential: onConfirm,
    disabled,
}: {
    onCredential: (token: string) => void;
    disabled: boolean;
}) {
    const { t, i18n } = useTranslation('common');
    const container = useRef<HTMLDivElement>(null);
    const latest = useRef({ onConfirm, disabled });
    latest.current = { onConfirm, disabled };
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        let active = true;
        const callback = (response: Credential) => {
            if (active && !latest.current.disabled && response.credential)
                latest.current.onConfirm(response.credential);
        };
        const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
        if (!clientId) {
            setFailed(true);
            return;
        }
        loadGoogle(i18n.language)
            .then((identity) => {
                if (!active || !container.current) return;
                if (!initialized) {
                    identity.initialize({
                        client_id: clientId,
                        callback: (response) => {
                            const receive = receiveCredential;
                            receiveCredential = undefined;
                            receive?.(response);
                        },
                        auto_select: false,
                    });
                    initialized = true;
                }
                container.current.replaceChildren();
                identity.renderButton(container.current, {
                    type: 'standard',
                    theme: 'outline',
                    size: 'large',
                    text: 'continue_with',
                    locale: i18n.language,
                    click_listener: () => {
                        if (active && !latest.current.disabled)
                            receiveCredential = callback;
                    },
                });
            })
            .catch(() => {
                if (active) setFailed(true);
            });
        return () => {
            active = false;
            if (receiveCredential === callback) receiveCredential = undefined;
        };
    }, [i18n.language]);
    return (
        <div className="space-y-3">
            {failed ? (
                <p role="alert">{t('googleConfirmationUnavailable')}</p>
            ) : (
                <div
                    role="group"
                    ref={container}
                    aria-label={t('continueWithGoogle')}
                />
            )}
        </div>
    );
}
