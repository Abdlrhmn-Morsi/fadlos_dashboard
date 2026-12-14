import assert from 'node:assert/strict';
import { test } from 'node:test';
import { componentHarness, elements } from '../../test-utils/component-harness.mjs';

test('Escape closes page search with a nonempty query instead of only clearing the native search input', () => {
    const harness = componentHarness(new URL('./DashboardSearch.tsx', import.meta.url), {
        'react-i18next': { useTranslation: () => ({ t: key => key }) },
        'react-router-dom': { Link: 'a' },
    });
    const props = { navigation: { current: null } };
    let tree = harness.render(props);
    let closed = 0;
    elements(tree).find(el => el.type === 'dialog').ref.current = { close: () => closed++ };
    elements(tree).find(el => el.type === 'input').props.onChange({ target: { value: 'Roles' } });
    tree = harness.render(props);
    const input = elements(tree).find(el => el.type === 'input');
    assert.equal(input.props.type, 'search');
    assert.equal(input.props.value, 'Roles');
    let prevented = false;
    input.props.onKeyDown({ key: 'Escape', preventDefault() { prevented = true; } });
    assert.equal(prevented, true);
    assert.equal(closed, 1);
    input.props.onKeyDown({ key: 'Enter', preventDefault() { assert.fail('Enter should retain its normal behavior'); } });
    assert.equal(closed, 1);
});
