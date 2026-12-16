import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { componentHarness, elements } from '../../../test-utils/component-harness.mjs';

test('the roster removal action has a translated accessible name in both languages', () => {
    for (const language of ['en', 'ar']) {
        const strings = JSON.parse(readFileSync(new URL(`../../../locales/${language}/delivery.json`, import.meta.url)));
        const t = (key) => key.split('.').reduce((value, part) => value?.[part], strings) ?? key;
        const f = componentHarness(new URL('./DriverRosterCards.tsx', import.meta.url), {
            'react-i18next': { useTranslation: () => ({ t }) },
            'react-router-dom': { Link: 'a' },
        });
        let removed;
        const nodes = elements(f.render({ drivers: [{ id: 'qa', name: 'QA driver', deliveryProfile: { driverType: 'STORE_DRIVER' } }], canRemove: true, onRemove: (id) => { removed = id; } }));
        const button = nodes.find((node) => node.type === 'button');
        assert.equal(button.props['aria-label'], strings.drivers.remove_title);
        assert(!button.props['aria-label'].includes('workflow.'));
        button.props.onClick();
        assert.equal(removed, 'qa');
    }
});
