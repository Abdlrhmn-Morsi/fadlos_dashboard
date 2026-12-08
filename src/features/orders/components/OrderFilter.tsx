import {
    Listbox,
    ListboxButton,
    ListboxOption,
    ListboxOptions,
} from '@headlessui/react';
import { Check, ChevronDown } from 'lucide-react';
import { useLanguage } from '../../../contexts/LanguageContext';
export default function OrderFilter({
    value,
    onChange,
    label,
    options,
}: {
    value: string;
    onChange: (value: string) => void;
    label: string;
    options: { value: string; label: string }[];
}) {
    const { isRTL } = useLanguage();
    const selected =
        options.find((option) => option.value === value)?.label || label;
    return (
        <Listbox value={value} onChange={onChange}>
            <ListboxButton
                className="order-filter-button"
                aria-label={`${label}: ${selected}`}
            >
                <span>{selected}</span>
                <ChevronDown size={16} aria-hidden="true" />
            </ListboxButton>
            <ListboxOptions
                className="order-filter-options"
                anchor="bottom start"
                modal={false}
                dir={isRTL ? 'rtl' : 'ltr'}
            >
                {options.map((option) => (
                    <ListboxOption
                        className="order-filter-option"
                        key={option.value}
                        value={option.value}
                    >
                        {({ selected }) => (
                            <>
                                <span>{option.label}</span>
                                {selected && (
                                    <Check size={16} aria-hidden="true" />
                                )}
                            </>
                        )}
                    </ListboxOption>
                ))}
            </ListboxOptions>
        </Listbox>
    );
}
