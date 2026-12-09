import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import React from 'react';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const Stub = ({ children }) => React.createElement('div', null, children);

/** Executes real component handlers/effects while isolating HTTP and React scheduling. */
export function componentHarness(url, dependencies = {}, initialStates = []) {
    const states = [...initialStates];
    const effects = [];
    let stateIndex = 0;
    let effectIndex = 0;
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
        useRef: current => ({ current }),
    };
    const exports = {};
    vm.runInNewContext(ts.transpileModule(readFileSync(url, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText, {
        exports, console, setTimeout, clearTimeout, URLSearchParams,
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
        render() { stateIndex = 0; effectIndex = 0; pending = []; return exports.default(); },
        async effects() { pending.forEach(effect => effect()); await new Promise(resolve => setImmediate(resolve)); },
    };
}

export function elements(element) {
    if (!element || typeof element !== 'object') return [];
    return [element, ...React.Children.toArray(element.props?.children).flatMap(elements)];
}
