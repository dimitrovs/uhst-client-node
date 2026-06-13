/**
 * Node does not provide a global `EventSource` (used for the relay's
 * Server-Sent Events stream), unlike browsers. This module installs the
 * `eventsource` package as a global the first time it is imported, so the rest
 * of the library can use `EventSource` exactly like it would in a browser.
 *
 * `fetch` and `MessageEvent` are already global on supported Node versions.
 */
import * as EventSourceModule from 'eventsource';

const g = globalThis as any;
if (typeof g.EventSource === 'undefined') {
  const mod = EventSourceModule as any;
  // Support `{ EventSource }` (v2+), `export =` default, or a bare class.
  g.EventSource = mod.EventSource ?? mod.default ?? mod;
}
