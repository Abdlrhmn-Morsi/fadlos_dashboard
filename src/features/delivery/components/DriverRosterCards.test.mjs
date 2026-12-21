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

test('each card has one native details link and an independent removal action', () => {
    const f = componentHarness(new URL('./DriverRosterCards.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        'react-router-dom': { Link: 'a' },
    });
    const from = '/delivery-drivers?tab=active&page=2';
    let removed;
    const nodes = elements(f.render({
        drivers: [{ id: 'driver-1', name: 'يوسف سعيد', username: 'youssef', activeDeliveriesCount: 3,
            deliveryProfile: { driverType: 'STORE_DRIVER', isAvailableForWork: true } }],
        from, canRemove: true, onRemove: id => { removed = id; },
    }));
    const links = nodes.filter(node => node.type === 'a');
    assert.equal(links.length, 1, 'one keyboard stop opens the driver details');
    assert.equal(links[0].props.to, '/delivery-drivers/driver-1');
    assert.equal(links[0].props.state.from, from);
    assert.match(links[0].props['aria-label'], /يوسف سعيد/);
    assert(!elements(links[0]).some(node => node.type === 'button'), 'no action is nested in the details link');
    const remove = nodes.find(node => node.type === 'button');
    remove.props.onClick();
    assert.equal(removed, 'driver-1');
    assert(nodes.some(node => node.props?.['data-ready'] === true));
});

test('view-only and resignation cards keep details navigation without exposing removal', () => {
    const f = componentHarness(new URL('./DriverRosterCards.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        'react-router-dom': { Link: 'a' },
    });
    for (const props of [
        { canRemove: false, driver: { id: 'qa', name: 'QA driver' } },
        { canRemove: true, driver: { id: 'qa', name: 'QA driver', resignation: { phase: 'NOTICE' } } },
    ]) {
        const nodes = elements(f.render({ drivers: [props.driver], canRemove: props.canRemove }));
        assert.equal(nodes.filter(node => node.type === 'a').length, 1);
        assert.equal(nodes.filter(node => node.type === 'button').length, 0);
    }
    const nodes = elements(f.render({ drivers: [{ id: 'qa' }], canRemove: true, pending: true }));
    assert.equal(nodes.find(node => node.type === 'button').props.disabled, true);
});
