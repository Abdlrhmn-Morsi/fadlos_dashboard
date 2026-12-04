import { useState } from 'react';
import { BadgeCheck } from 'lucide-react';

export default function StoreAvatar({
    name,
    logo,
    verified = false,
}: {
    name: string;
    logo?: string | null;
    verified?: boolean;
}) {
    const [failedLogo, setFailedLogo] = useState<string | null>(null);
    const initials = name.trim().split(/\s+/).slice(0, 2)
        .map((word) => Array.from(word)[0]).join('').toLocaleUpperCase();

    return (
        <span className="dashboard-store-avatar" aria-hidden="true">
            {logo && logo !== failedLogo ? (
                <img src={logo} alt="" onError={() => setFailedLogo(logo)} />
            ) : (
                <span className="dashboard-store-initials">{initials}</span>
            )}
            {verified && <BadgeCheck className="dashboard-store-verified" size={14} />}
        </span>
    );
}
