import React from 'react';
import { useTranslation } from 'react-i18next';
import {
    UtensilsCrossed, CakeSlice, Sandwich, Croissant, Coffee,
    CookingPot, CupSoda, Store, type LucideIcon,
} from 'lucide-react';
import type { BusinessType } from '../business-types/models/business-type.model';

const icons: Record<string, LucideIcon> = {
    restaurant: UtensilsCrossed,
    dessert_shop: CakeSlice,
    fast_food: Sandwich,
    bakery: Croissant,
    cafe: Coffee,
    restaurant_cafe: CookingPot,
    kahwa: CupSoda,
};
interface Props {
    types: Pick<BusinessType, 'id' | 'code' | 'en_name' | 'ar_name'>[];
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
                    const Icon = icons[type.code] || Store;
                    return (
                        <label className="business-type-choice" key={type.id}>
                            <Icon size={22} aria-hidden="true" />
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
