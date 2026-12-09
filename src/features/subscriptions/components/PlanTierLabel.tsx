import { Crown, Leaf, Shield, Zap } from 'lucide-react';

export default function PlanTierLabel({ tier }: { tier: string }) {
    const Icon =
        tier === 'premium'
            ? Crown
            : tier === 'pro'
              ? Zap
              : tier === 'free'
                ? Leaf
                : Shield;
    return (
        <span className="plan-tier-mark" aria-hidden="true">
            <Icon size={20} />
        </span>
    );
}
