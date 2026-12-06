import { useState, useRef, useEffect, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import authApi from './api/auth.api';
import AuthLayout from './AuthLayout';
import { AuthField, AuthMessage, AuthSteps, AuthSubmit } from './AuthUI';
import { authError, normalizeCode } from './auth.utils';
import { getPortal } from '../../portal';

export default function ForgotPassword() {
    const { t } = useTranslation('auth');
    const admin = getPortal() === 'admin';
    const scopedPortal = ['admin', 'business'].includes(getPortal());
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [complete, setComplete] = useState(false);
    const [tokens, setTokens] = useState({ session: '', authorized: '' });
    const [formData, setFormData] = useState({
        email: '',
        code: '',
        newPassword: '',
        confirmPassword: '',
    });
    const stepRegion = useRef<HTMLDivElement>(null);
    const previousStep = useRef(1);
    useEffect(() => {
        if (previousStep.current !== step || complete)
            stepRegion.current?.focus();
        previousStep.current = step;
    }, [step, complete]);
    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        setError(null);
        if (step === 3 && formData.newPassword !== formData.confirmPassword) {
            setError(t('passwordsDoNotMatch'));
            return;
        }
        setLoading(true);
        try {
            if (step === 1) {
                const response = await authApi.forgotPassword(formData.email);
                setTokens({
                    session: response.resetSessionToken,
                    authorized: '',
                });
                setStep(2);
            } else if (step === 2) {
                const response = await authApi.verifyResetCode(
                    formData.code,
                    tokens.session,
                );
                setTokens((previous) => ({
                    ...previous,
                    authorized: response.authorizedResetToken,
                }));
                setStep(3);
            } else {
                await authApi.resetPassword(
                    formData.newPassword,
                    tokens.authorized,
                );
                setComplete(true);
                setTokens({ session: '', authorized: '' });
            }
        } catch (error: unknown) {
            setError(authError(error, t('modern.resetError')));
        } finally {
            setLoading(false);
        }
    };
    const changeStep = (value: number) => {
        setError(null);
        setStep(value);
        setFormData((previous) => ({
            ...previous,
            code: '',
            newPassword: '',
            confirmPassword: '',
        }));
        setTokens((previous) => ({
            session: value === 1 ? '' : previous.session,
            authorized: '',
        }));
    };
    const titles = [
        t('modern.forgotTitle'),
        t('verifyCode'),
        t('modern.newPasswordTitle'),
    ];
    const descriptions = [
        t(scopedPortal ? 'portalRecoveryInstruction' : 'requestCodeInstruction'),
        t('verifyCodeInstruction'),
        t('resetPasswordInstruction'),
    ];
    return (
        <AuthLayout
            title={complete ? t('modern.passwordUpdated') : titles[step - 1]}
            description={
                complete
                    ? t(admin ? 'admin.passwordUpdatedIntro' : 'modern.passwordUpdatedIntro')
                    : descriptions[step - 1]
            }
        >
            <div
                ref={stepRegion}
                tabIndex={-1}
                className="auth-step-region"
                role="group"
                aria-label={
                    complete ? t('modern.passwordUpdated') : titles[step - 1]
                }
            >
                {complete ? (
                    <div className="auth-recovery-success">
                        <CheckCircle2 size={36} strokeWidth={1.5} />
                        <Link to="/login" className="auth-submit">
                            {t('backToLogin')}
                            <ArrowLeft size={18} className="rtl:rotate-180" />
                        </Link>
                    </div>
                ) : (
                    <>
                        <AuthSteps
                            current={step}
                            labels={[
                                t('modern.emailStep'),
                                t('modern.codeStep'),
                                t('modern.passwordStep'),
                            ]}
                        />
                        {error && <AuthMessage>{error}</AuthMessage>}
                        <form onSubmit={handleSubmit} className="auth-form">
                            {step === 1 && (
                                <AuthField
                                    id="reset-email"
                                    name="email"
                                    label={t(scopedPortal ? 'identifier' : 'emailAddress')}
                                    type={scopedPortal ? 'text' : 'email'}
                                    icon={Mail}
                                    autoComplete={scopedPortal ? 'username' : 'email'}
                                    dir="ltr"
                                    placeholder={t('emailPlaceholder')}
                                    value={formData.email}
                                    onChange={(event) =>
                                        setFormData({
                                            ...formData,
                                            email: event.target.value,
                                        })
                                    }
                                    required
                                />
                            )}
                            {step === 2 && (
                                <>
                                    <AuthField
                                        id="reset-code"
                                        name="code"
                                        label={t('resetCode')}
                                        className="auth-code"
                                        autoComplete="one-time-code"
                                        inputMode="numeric"
                                        dir="ltr"
                                        pattern="[0-9]{6}"
                                        maxLength={6}
                                        minLength={6}
                                        placeholder="000000"
                                        value={formData.code}
                                        onChange={(event) =>
                                            setFormData({
                                                ...formData,
                                                code: normalizeCode(
                                                    event.target.value,
                                                ),
                                            })
                                        }
                                        required
                                    />
                                    <p className="auth-code-note">
                                        {t('modern.codeSentTo')}{' '}
                                        <bdi>{formData.email}</bdi>
                                    </p>
                                </>
                            )}
                            {step === 3 && (
                                <>
                                    <AuthField
                                        id="new-password"
                                        name="newPassword"
                                        label={t('newPassword')}
                                        type="password"
                                        autoComplete="new-password"
                                        minLength={8}
                                        hint={t('modern.resetPasswordHint')}
                                        placeholder={t('passwordPlaceholder')}
                                        value={formData.newPassword}
                                        onChange={(event) =>
                                            setFormData({
                                                ...formData,
                                                newPassword: event.target.value,
                                            })
                                        }
                                        required
                                    />
                                    <AuthField
                                        id="confirm-password"
                                        name="confirmPassword"
                                        label={t('confirmNewPassword')}
                                        type="password"
                                        autoComplete="new-password"
                                        minLength={8}
                                        placeholder={t('passwordPlaceholder')}
                                        value={formData.confirmPassword}
                                        onChange={(event) =>
                                            setFormData({
                                                ...formData,
                                                confirmPassword:
                                                    event.target.value,
                                            })
                                        }
                                        required
                                    />
                                </>
                            )}
                            <AuthSubmit loading={loading}>
                                {step === 1
                                    ? t('sendResetCode')
                                    : step === 2
                                      ? t('verifyCode')
                                      : t('resetPassword')}
                            </AuthSubmit>
                        </form>
                        {step > 1 && (
                            <button
                                type="button"
                                className="auth-back"
                                disabled={loading}
                                onClick={() => changeStep(step - 1)}
                            >
                                <ArrowLeft
                                    size={14}
                                    className="rtl:rotate-180"
                                />
                                {t(step === 2 ? 'backToEmail' : 'backToVerify')}
                            </button>
                        )}
                    </>
                )}
            </div>
            {!complete && (
                <p className="auth-switch">
                    <Link to="/login">{t('backToLogin')}</Link>
                </p>
            )}
        </AuthLayout>
    );
}
