import {
    Listbox,
    ListboxButton,
    ListboxOption,
    ListboxOptions,
} from '@headlessui/react';
import { Check, ChevronDown } from 'lucide-react';
import { useLanguage } from '../../../contexts/LanguageContext';

export default function BatchFilter({
    value,
    onChange,
    label,
    options,
}: {
    value: string;
    onChange: (value: string) => void;
    label: string;
    options: string[];
}) {
    const { isRTL } = useLanguage();
    return (
        <Listbox value={value} onChange={onChange}>
            <ListboxButton
                className="batch-filter-button"
                aria-label={`${label}: ${value || label}`}
            >
                <span>{value || label}</span>
                <ChevronDown size={16} aria-hidden="true" />
            </ListboxButton>
            <ListboxOptions
                anchor="bottom start"
                modal={false}
                className="batch-filter-options"
                dir={isRTL ? 'rtl' : 'ltr'}
            >
                {['', ...options].map((option) => (
                    <ListboxOption
                        key={option}
                        value={option}
                        className="batch-filter-option"
                    >
                        {({ selected }) => (
                            <>
                                <span>{option || label}</span>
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
