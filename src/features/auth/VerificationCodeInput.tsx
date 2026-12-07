import { useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { normalizeCode } from './auth.utils';

export default function VerificationCodeInput({
    onChange,
    disabled = false,
    errorId,
}: {
    onChange: (code: string) => void;
    disabled?: boolean;
    errorId?: string;
}) {
    const { t } = useTranslation('auth');
    const [digits, setDigits] = useState<string[]>(() => Array(6).fill(''));
    const inputs = useRef<(HTMLInputElement | null)[]>([]);
    const focus = (index: number) => {
        const input = inputs.current[Math.max(0, Math.min(5, index))];
        input?.focus();
        input?.select();
    };
    const update = (next: string[]) => {
        setDigits(next);
        onChange(next.join(''));
    };
    const enter = (index: number, value: string) => {
        const code = normalizeCode(value);
        if (!code) return;
        const start = code.length === 6 ? 0 : index;
        const next = [...digits];
        [...code].forEach((digit, offset) => {
            if (start + offset < 6) next[start + offset] = digit;
        });
        update(next);
        focus(start + code.length);
    };
    const handleKey = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            focus(index + (event.key === 'ArrowLeft' ? -1 : 1));
        } else if (event.key === 'Backspace' || event.key === 'Delete') {
            event.preventDefault();
            const target = event.key === 'Backspace' && !digits[index]
                ? Math.max(0, index - 1)
                : index;
            const next = [...digits];
            next[target] = '';
            update(next);
            focus(target);
        }
    };

    return (
        <fieldset className="auth-code-field" disabled={disabled}>
            <legend>{t('resetCode')}</legend>
            <div className="auth-code-boxes" dir="ltr">
                {digits.map((digit, index) => (
                    <input
                        key={index}
                        ref={(element) => { inputs.current[index] = element; }}
                        className="auth-code-digit"
                        type="text"
                        name={`code-${index + 1}`}
                        aria-label={t('codeDigit', { position: index + 1 })}
                        aria-invalid={Boolean(errorId) || undefined}
                        aria-describedby={errorId}
                        inputMode="numeric"
                        autoComplete={index === 0 ? 'one-time-code' : 'off'}
                        autoFocus={index === 0}
                        maxLength={6}
                        pattern="[0-9]"
                        required
                        value={digit}
                        data-filled={Boolean(digit)}
                        onFocus={(event) => event.currentTarget.select()}
                        onChange={(event) => {
                            if (event.target.value) enter(index, event.target.value);
                            else {
                                const next = [...digits];
                                next[index] = '';
                                update(next);
                            }
                        }}
                        onPaste={(event) => {
                            event.preventDefault();
                            enter(index, event.clipboardData.getData('text'));
                        }}
                        onKeyDown={(event) => handleKey(index, event)}
                    />
                ))}
            </div>
        </fieldset>
    );
}
