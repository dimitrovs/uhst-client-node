var _a, _b;
/**
 * Node does not provide a global `EventSource` (used for the relay's
 * Server-Sent Events stream), unlike browsers. This module installs the
 * `eventsource` package as a global the first time it is imported, so the rest
 * of the library can use `EventSource` exactly like it would in a browser.
 *
 * `fetch` and `MessageEvent` are already global on supported Node versions.
 */
import * as EventSourceModule from 'eventsource';
const g = globalThis;
if (typeof g.EventSource === 'undefined') {
    const mod = EventSourceModule;
    // Support `{ EventSource }` (v2+), `export =` default, or a bare class.
    g.EventSource = (_b = (_a = mod.EventSource) !== null && _a !== void 0 ? _a : mod.default) !== null && _b !== void 0 ? _b : mod;
}
//# sourceMappingURL=polyfill.js.map