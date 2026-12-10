import assert from 'node:assert/strict';
import { test } from 'node:test';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';

function setup() {
    const saved = [];
    const page = componentHarness(new URL('./AddonForm.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        'react-router-dom': { useNavigate: () => () => {}, useParams: () => ({ id: 'sauce' }) },
        '../../../contexts/LanguageContext': { useLanguage: () => ({ isRTL: true }) },
        '../../../contexts/AuthContext': { useAuth: () => ({ hasPermission: () => true }) },
        '../../../contexts/CacheContext': { useCache: () => ({ invalidateCache() {} }) },
        '../../../utils/toast': { toast: { success() {}, error() {} } },
        '../api/addons.api': { default: {
            getAddon: async () => ({ name: 'Sauce', nameAr: 'صوص', price: 20, inventory: 0, trackInventory: false, isActive: true, image: 'https://assets.example.test/sauce.webp' }),
            updateAddon: async (id, body) => saved.push({ id, body }),
        } },
    });
    const view = () => elements(page.render());
    const submit = () => view().find(x => x.type === 'form').props.onSubmit({ preventDefault() {} });
    return { page, saved, view, submit };
}

test('saving other add-on fields preserves the existing image URL', async () => {
    const f = setup();
    f.view(); await f.page.effects();
    await f.submit();
    assert.equal(f.saved[0].body.get('image'), 'https://assets.example.test/sauce.webp');
});

test('removing an existing image submits an explicit empty image field', async () => {
    const f = setup();
    f.view(); await f.page.effects();
    f.view().find(x => x.props?.action === 'close').props.onClick();
    assert.equal(f.view().filter(x => x.type === 'img').length, 0);
    await f.submit();
    assert.equal(f.saved[0].body.get('image'), '');
});
