import assert from 'node:assert/strict';
import { test } from 'node:test';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';

function setup(kind) {
    const requests = [], messages = [], saved = [];
    const tools = { default: { translate(text) {
        let resolve;
        const result = new Promise(done => { resolve = done; });
        requests.push({ text, resolve });
        return result;
    } } };
    const props = { onClose() {}, onSuccess() {} };
    const product = kind !== 'category';
    const variant = kind.startsWith('variant');
    const sourceLabel = kind === 'description' ? 'placeholderDescAr' : kind === 'variantName' ? 'optionNameArPlaceholder' : kind === 'variantValue' ? 'valueArLabel' : product ? 'placeholderNameAr' : 'categoryNameAr';
    const targetLabel = kind === 'description' ? 'placeholderDescEn' : kind === 'variantName' ? 'optionNameEnPlaceholder' : kind === 'variantValue' ? 'valueEnLabel' : product ? 'placeholderNameEn' : 'categoryNameEn';
    const page = componentHarness(new URL(product ? '../../products/ProductForm.tsx' : './CategoryFormModal.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        'react-router-dom': { useNavigate: () => () => {}, useParams: () => ({}) },
        [product ? '../../contexts/LanguageContext' : '../../../contexts/LanguageContext']: { useLanguage: () => ({ isRTL: false }) },
        [product ? '../../utils/toast' : '../../../utils/toast']: { toast: { success: message => messages.push(message), error() {} } },
        [product ? '../../services/tools.api' : '../../../services/tools.api']: tools,
        '../../contexts/AuthContext': { useAuth: () => ({ hasPermission: () => true, user: { role: 'store_owner' } }) },
        '../../contexts/CacheContext': { useCache: () => ({ invalidateCache() {} }) },
        './api/products.api': { default: { getSellerProducts: async () => ({ data: [] }), createProduct: async data => { saved.push(data); } } },
        '../categories/api/categories.api': { default: { getSellerCategories: async () => ({ data: [] }) } },
        '../addons/api/addons.api': { default: { getAddons: async () => ({ data: [] }) } },
        '../subscriptions/api/subscriptions.api': { getMySubscriptionUsage: async () => ({ features: ['frequently_bought_together'] }) },
        '../api/categories.api': { default: { createCategory: async data => { saved.push(data); return { id: 'category' }; } } },
    });
    if (variant) {
        page.render(props);
        const value = () => ({ value: '', valueAr: '', hex: '#000000', price: '0', sortOrder: '0', inventory: '0', trackInventory: false });
        const option = () => ({ name: '', nameAr: '', isColor: false, isRequired: false, sortOrder: '0', values: [value(), value()] });
        page.states[5].variants = kind === 'variantName' ? [option(), option()] : [option()];
    }
    const input = (label, index = 0) => elements(page.render(props)).filter(element => ['input', 'textarea'].includes(element.type) && element.props['aria-label'] === label)[index];
    const change = (label, value) => input(label).props.onChange({ target: { value } });
    const translate = text => {
        change(sourceLabel, text);
        return input(sourceLabel).props.onBlur({ target: { value: text } });
    };
    return { page, props, requests, messages, saved, sourceLabel, targetLabel, input, change, translate, variant };
}

for (const kind of ['category', 'name', 'description', 'variantName', 'variantValue']) {
    test(`${kind}: delayed translation preserves manually entered English`, async () => {
        const f = setup(kind);
        const pending = f.translate('مخبوزات');
        f.change(f.targetLabel, 'QA Bakery');
        f.requests[0].resolve({ translatedText: 'Bakery' });
        await pending;
        assert.equal(f.input(f.targetLabel).props.value, 'QA Bakery');
        assert.equal(f.messages.length, 0, 'discarded translations must not announce success');
        if (kind === 'category') {
            await elements(f.page.render(f.props)).find(element => element.type === 'form').props.onSubmit({ preventDefault() {} });
            assert.equal(f.saved[0].name, 'QA Bakery', 'submission must preserve the manual text');
        } else {
            await elements(f.page.render(f.props)).find(element => element.type === 'form').props.onSubmit({ preventDefault() {} });
            const key = kind === 'variantName' ? 'variants[0][name]' : kind === 'variantValue' ? 'variants[0][values][0][value]' : kind;
            assert.equal(f.saved[0].get(key), 'QA Bakery', 'multipart submission must retain the manual text');
        }
    });
    test(`${kind}: changed Arabic invalidates the old response even before another blur`, async () => {
        const f = setup(kind);
        const pending = f.translate('قديم');
        f.change(f.sourceLabel, 'جديد');
        f.requests[0].resolve('Old');
        await pending;
        assert.equal(f.input(f.targetLabel).props.value, '');
        assert.equal(f.messages.length, 0);
    });
    test(`${kind}: latest request wins when responses complete in reverse order`, async () => {
        const f = setup(kind);
        const old = f.translate('قديم');
        const latest = f.translate('جديد');
        f.requests[1].resolve('New');
        await latest;
        f.requests[0].resolve('Old');
        await old;
        assert.equal(f.input(f.targetLabel).props.value, 'New');
        assert.equal(f.messages.length, f.variant ? 0 : 1);
    });
    test(`${kind}: an older same-source response waits for the latest request`, async () => {
        const f = setup(kind);
        const old = f.translate('مخبوزات');
        const latest = f.input(f.sourceLabel).props.onBlur({ target: { value: 'مخبوزات' } });
        f.requests[0].resolve('Older translation');
        await old;
        assert.equal(f.input(f.targetLabel).props.value, '');
        f.requests[1].resolve('Latest translation');
        await latest;
        assert.equal(f.input(f.targetLabel).props.value, 'Latest translation');
    });
    test(`${kind}: blank English still autofills and existing English is preserved`, async () => {
        const f = setup(kind);
        const pending = f.translate('مخبوزات');
        f.requests[0].resolve('Bakery');
        await pending;
        assert.equal(f.input(f.targetLabel).props.value, 'Bakery');
        const unnecessary = f.translate('جديد');
        f.requests[1]?.resolve('New');
        await unnecessary;
        assert.equal(f.requests.length, 1, 'a populated English field must not request automatic replacement');
        assert.equal(f.input(f.targetLabel).props.value, 'Bakery');
    });
    test(`${kind}: an unmounted form discards its pending response`, async () => {
        const f = setup(kind);
        f.page.render(f.props);
        await f.page.effects();
        const pending = f.translate('مخبوزات');
        f.page.unmount();
        const before = JSON.stringify(f.page.states);
        f.requests[0].resolve('Bakery');
        await pending;
        assert.equal(JSON.stringify(f.page.states), before);
        assert.equal(f.messages.length, 0);
    });
}

for (const kind of ['variantName', 'variantValue']) test(`${kind}: removing an earlier row cannot redirect a pending translation`, async () => {
    const f = setup(kind);
    f.input(f.sourceLabel, 1).props.onChange({ target: { value: 'مخبوزات' } });
    const pending = f.input(f.sourceLabel, 1).props.onBlur();
    const view = elements(f.page.render(f.props));
    const remove = kind === 'variantName'
        ? view.find(element => element.type === 'button' && element.props.title === 'removeOption')
        : view.find(element => element.props?.action === 'close');
    remove.props.onClick();
    f.requests[0].resolve('Bakery');
    await pending;
    const rows = kind === 'variantName' ? f.page.states[5].variants : f.page.states[5].variants[0].values;
    assert.equal(rows.length, 1, 'removed rows must not be restored by delayed callbacks');
    assert.equal(f.input(f.targetLabel).props.value, '', 'a shifted row must not receive another row’s translation');
});
