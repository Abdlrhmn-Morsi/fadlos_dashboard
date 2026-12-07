import { useState } from 'react';

export default function BusinessTypeIcon({ icon, className = '' }: { icon?: string | null; className?: string }) {
    const [failed, setFailed] = useState<string | null>(null);
    if (!icon || icon === failed || !/^(https:\/\/|blob:)/.test(icon)) return null;
    return <img src={icon} alt="" aria-hidden="true" width={24} height={24} className={`business-type-image shrink-0 object-contain ${className}`} onError={() => setFailed(icon)} />;
}
