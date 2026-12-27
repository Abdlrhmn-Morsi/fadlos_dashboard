import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import i18next from 'i18next';
const require = createRequire(import.meta.url);
const compile = (file) =>
    ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            jsx: ts.JsxEmit.ReactJSX,
        },
    }).outputText;
const policy = {};
vm.runInNewContext(compile('../api/subscription-policy.ts'), {
    exports: policy,
});
function card(language, props) {
    const i18n = i18next.createInstance();
    i18n.init({
        lng: language,
        defaultNS: 'subscriptions',
        resources: {
            [language]: {
                subscriptions: JSON.parse(
                    readFileSync(
                        new URL(
                            `../../../locales/${language}/subscriptions.json`,
                            import.meta.url,
                        ),
                        'utf8',
                    ),
                ),
            },
        },
        initImmediate: false,
    });
    const exports = {};
    vm.runInNewContext(compile('./SubscriptionPlanCard.tsx'), {
        exports,
        require: (id) => {
            if (['react/jsx-runtime', 'lucide-react'].includes(id))
                return require(id);
            if (id === 'react-i18next')
                return { useTranslation: () => ({ t: i18n.t.bind(i18n) }) };
            if (id === '../api/subscription-policy') return policy;
            if (id === './PlanTierLabel') return { default: () => null };
            throw new Error(id);
        },
    });
    return renderToStaticMarkup(
        React.createElement(exports.default, {
            processingId: null,
            confirmingCheckout: false,
            onSubscribe() {},
            ...props,
        }),
    );
}
const plan = {
    id: 'pro',
    name: 'Pro',
    description: '',
    currency: 'EGP',
    pricing: { monthly: 270, yearly: 2690 },
    features: [],
    limits: {},
};
const free = {
    plan: 'free',
    purchasedPlan: 'free',
    source: 'free',
    status: 'active',
    pendingPaddleCancellation: false,
};

test('yearly cards preserve the monthly equivalent and actual annual charge in both languages', () => {
    for (const language of ['en', 'ar']) {
        const html = card(language, {
            plan,
            usage: free,
            billingCycle: 'yearly',
        });
        assert.match(html, /224\.17/);
        assert.match(html, /2690 EGP/);
        assert.match(html, /data-plan="pro"/);
        assert(!html.includes('disabled=""'));
    }
});

test('an active code subscription keeps other purchases blocked and current-plan cancellation available', () => {
    const usage = {
        ...free,
        plan: 'pro',
        purchasedPlan: 'pro',
        source: 'code',
    };
    const blocked = card('en', {
        plan: { ...plan, id: 'premium' },
        usage,
        billingCycle: 'monthly',
    });
    assert.match(blocked, /disabled=""/);
    const current = card('en', { plan, usage, billingCycle: 'monthly' });
    assert.match(current, /Cancel Subscription/);
    assert(!current.includes('disabled=""'));
    const scheduled = card('en', {
        plan,
        usage: { ...usage, cancelAtPeriodEnd: true },
        billingCycle: 'monthly',
    });
    assert.match(scheduled, /disabled=""/);
    assert.match(scheduled, /Cancellation scheduled/);
});


test('prepaid PayTabs access is paid until period end without suggesting automatic renewal', () => {
    for (const language of ['en','ar']) {
        const html=card(language,{plan,usage:{...free,plan:'pro',purchasedPlan:'pro',source:'paytabs',provider:'paytabs',providerSubscriptionId:'11111111-1111-4111-8111-111111111111',cancelAtPeriodEnd:true},billingCycle:'monthly'});
        assert.match(html,language==='en'?/Paid until period end/:/مدفوع حتى نهاية الفترة/);
        assert.match(html,/270/);assert.match(html,/EGP/);assert.match(html,/disabled=""/);
    }
});
