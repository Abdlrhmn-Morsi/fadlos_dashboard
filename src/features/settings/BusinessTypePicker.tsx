import React from 'react';
import { useTranslation } from 'react-i18next';
import BusinessTypeIcon from '../business-types/components/BusinessTypeIcon';
import type { BusinessType } from '../business-types/models/business-type.model';

interface Props {
    types: Pick<BusinessType, 'id' | 'code' | 'en_name' | 'ar_name' | 'icon'>[];
    value: string;
    onChange: (id: string) => void;
    disabled?: boolean;
}
export default function BusinessTypePicker({ types, value, onChange, disabled = false }: Props) {
    const { t, i18n } = useTranslation(['stores', 'common']);
    const arabic = i18n.language.startsWith('ar');
    return (
        <fieldset className="business-type-picker" disabled={disabled}>
            <legend className="workspace-label">{t('common:businessTypes')}</legend>
            <p className="business-type-help">{t('chooseBusinessType')}</p>
            <div className="business-type-options">
                {types.map(type => {
                    return (
                        <label className="business-type-choice" key={type.id}>
                            <BusinessTypeIcon icon={type.icon} />
                            <span>{arabic ? type.ar_name || type.en_name : type.en_name || type.ar_name}</span>
                            <input
                                className="business-type-radio"
                                type="radio"
                                name="store-business-type"
                                value={type.id}
                                checked={value === type.id}
                                onChange={() => onChange(type.id)}
                            />
                        </label>
                    );
                })}
            </div>
        </fieldset>
    );
}
