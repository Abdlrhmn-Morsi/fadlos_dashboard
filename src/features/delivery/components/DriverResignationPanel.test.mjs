import test from 'node:test';
import assert from 'node:assert/strict';
import {
    componentHarness,
    elements,
} from '../../../test-utils/component-harness.mjs';
const dependencies = {
    'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
    '../../../contexts/LanguageContext': {
        useLanguage: () => ({ isRTL: false }),
    },
};
const row = {
    phase: 'NOTICE',
    requestedAt: '2026-12-16T12:00:00Z',
    deadline: '2026-12-19T12:00:00Z',
    activeOrders: 2,
    unsettledCashCount: 1,
};
test('only notice offers early approval, with the actual outstanding handover shown', () => {
    const f = componentHarness(
        new URL('./DriverResignationPanel.tsx', import.meta.url),
        dependencies,
    );
    let calls = 0;
    const nodes = elements(
        f.render({ resignation: row, onApprove: () => calls++ }),
    );
    nodes.find((e) => e.type === 'button').props.onClick();
    assert.equal(calls, 1);
    assert(nodes.some((e) => e.type === 'bdi' && e.props.children === 2));
    assert.equal(
        elements(
            f.render({
                resignation: { ...row, phase: 'HANDOVER' },
                onApprove: () => calls++,
            }),
        ).filter((e) => e.type === 'button').length,
        0,
    );
    assert.equal(
        elements(
            f.render({
                resignation: row,
                busy: true,
                onApprove: () => calls++,
            }),
        ).find((e) => e.type === 'button').props.disabled,
        true,
    );
});
test('shift controls cannot override driver readiness or an approved handover; busy is read only', () => {
    const f = componentHarness(
        new URL('./DriverAssignmentStatus.tsx', import.meta.url),
        dependencies,
    );
    const props = {
        dedicated: true,
        shiftEnabled: true,
        ready: false,
        busy: true,
        activeOrders: 2,
        canManage: true,
        pending: false,
        onToggleShift() {},
    };
    let nodes = elements(f.render(props));
    assert.equal(nodes.filter((e) => e.props.role === 'switch').length, 1);
    assert.equal(nodes.filter((e) => e.type === 'input').length, 0);
    assert.equal(
        nodes.find((e) => e.props.role === 'switch').props['aria-checked'],
        true,
    );
    assert(
        nodes.some(
            (e) => e.type === 'span' && e.props.children === 'handover.paused',
        ),
    );
    nodes = elements(
        f.render({ ...props, resignation: { ...row, phase: 'HANDOVER' } }),
    );
    assert.equal(
        nodes.find((e) => e.props.role === 'switch').props.disabled,
        true,
    );
});

for (const language of ['en', 'ar']) {
    test(`active-work counts never claim physical delivery before pickup (${language})`, async () => {
        const { readFileSync } = await import('node:fs');
        const strings = JSON.parse(readFileSync(new URL(`../../../locales/${language}/delivery.json`, import.meta.url), 'utf8'));
        const t = key => key.split('.').reduce((value, part) => value?.[part], strings) ?? key;
        const f = componentHarness(new URL('./DriverAssignmentStatus.tsx', import.meta.url), { 'react-i18next': { useTranslation: () => ({ t }) } });
        const props = { dedicated: true, shiftEnabled: true, ready: true, busy: true, activeOrders: 1, canManage: true, pending: false, onToggleShift() {} };
        for (const state of [{ busy: true, activeOrders: 1 }, { busy: false, activeOrders: 1 }, { busy: true, activeOrders: 0 }]) {
            const nodes = elements(f.render({ ...props, ...state }));
            assert(nodes.some(node => node.type === 'span' && node.props.children?.includes?.(strings.handover.activeWork)));
            assert(!nodes.some(node => node.props.children?.includes?.(strings.handover.delivering)));
        }
        assert(elements(f.render({ ...props, busy: false, activeOrders: 0 })).some(node => node.type === 'span' && node.props.children?.includes?.(strings.handover.noDeliveries)));
    });
}
