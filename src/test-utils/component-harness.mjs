import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import React from 'react';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const Stub = ({ children }) => React.createElement('div', null, children);

/** Executes real component handlers/effects while isolating HTTP and React scheduling. */
export function componentHarness(url, dependencies = {}, initialStates = [], exportName = 'default', globals = {}) {
    const states = [...initialStates];
    const effects = [];
    let stateIndex = 0;
    let effectIndex = 0;
    let refIndex = 0;
    const refs = [];
    let pending = [];
    const fakeReact = {
        ...React,
        useState(initial) {
            const index = stateIndex++;
            if (!(index in states)) states[index] = typeof initial === 'function' ? initial() : initial;
            return [states[index], value => { states[index] = typeof value === 'function' ? value(states[index]) : value; }];
        },
        useEffect(callback, deps) {
            const index = effectIndex++;
            const previous = effects[index];
            if (!previous || !deps || deps.some((value, i) => !Object.is(value, previous.deps[i]))) {
                pending.push(() => { previous?.cleanup?.(); effects[index] = { deps, cleanup: callback() }; });
            }
        },
        useCallback: fn => fn,
        useMemo: fn => fn(),
        useRef(current) {
            const index = refIndex++;
            if (!(index in refs)) refs[index] = { current };
            return refs[index];
        },
    };
    const exports = {};
    vm.runInNewContext(ts.transpileModule(readFileSync(url, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText, {
        ...globals, exports, console, setTimeout, clearTimeout, URLSearchParams, FormData,
        require(id) {
            if (id === 'react') return { ...fakeReact, default: fakeReact };
            if (id === 'clsx') return { default: require(id) };
            if (['react/jsx-runtime', 'lucide-react', 'recharts'].includes(id)) return require(id);
            if (id in dependencies) return dependencies[id];
            return new Proxy({}, { get: () => Stub });
        },
    });
    return {
        states,
        render(props) { stateIndex = 0; effectIndex = 0; refIndex = 0; pending = []; return exports[exportName](props); },
        async effects() { pending.forEach(effect => effect()); await new Promise(resolve => setImmediate(resolve)); },
        unmount() { effects.forEach(effect => effect?.cleanup?.()); },
    };
}

export function elements(element) {
    if (!element || typeof element !== 'object') return [];
    return [element, ...React.Children.toArray(element.props?.children).flatMap(elements)];
}
