import fs from "node:fs";
import vm from "node:vm";

const src = fs.readFileSync("/tmp/cb.js", "utf8");
const registered = [];
const injected = [];

const stubReact = {
  createElement: (type, props, ...children) => ({ type, props, children }),
  useState: (v) => [v, () => {}],
  useEffect: () => {},
  useRef: (v) => ({ current: v }),
};

const sandbox = {
  window: {
    __ModuleLoader__: {
      load: ({ id, factory }) => {
        const require = (name) => {
          if (name === "react") return stubReact;
          throw new Error("unexpected require: " + name);
        };
        const exportsObj = factory(require);
        sandbox.__exports = exportsObj;
        sandbox.__id = id;
      },
    },
  },
  document: { baseURI: "http://127.0.0.1:50000/" },
  fetch: async () => ({ ok: true, json: async () => ({ ok: true, result: {} }) }),
  URL,
  console,
};
vm.createContext(sandbox);
vm.runInContext(src, sandbox);

const mod = sandbox.__exports;
console.log("module id:", sandbox.__id);
console.log("inject:", JSON.stringify(mod.inject));
console.log("apply type:", typeof mod.apply);

const slotCtx = {
  inject: (deps, fn) => (fn ? fn(slotCtx) : undefined),
  slots: {
    inject: (name, fn) => { injected.push(name); return fn ? fn() : undefined; },
    register: (options, component) => { registered.push({ options, component }); return () => {}; },
  },
};
mod.apply(slotCtx);
console.log("injected slots:", JSON.stringify(injected));
console.log("registered:", JSON.stringify(registered.map((r) => ({ name: r.options.name, key: r.options.key, id: r.options.id, order: r.options.order, label: typeof r.options.label === "function" ? r.options.label() : r.options.label, component: typeof r.component }))));
