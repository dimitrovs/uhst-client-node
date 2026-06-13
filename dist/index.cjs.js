'use strict';

var EventSourceModule = require('eventsource');
var jwtDecode = require('jwt-decode');
var infEe = require('inf-ee');

function _interopNamespaceDefault(e) {
    var n = Object.create(null);
    if (e) {
        Object.keys(e).forEach(function (k) {
            if (k !== 'default') {
                var d = Object.getOwnPropertyDescriptor(e, k);
                Object.defineProperty(n, k, d.get ? d : {
                    enumerable: true,
                    get: function () { return e[k]; }
                });
            }
        });
    }
    n.default = e;
    return Object.freeze(n);
}

var EventSourceModule__namespace = /*#__PURE__*/_interopNamespaceDefault(EventSourceModule);

var _a, _b;
const g = globalThis;
if (typeof g.EventSource === 'undefined') {
    const mod = EventSourceModule__namespace;
    // Support `{ EventSource }` (v2+), `export =` default, or a bare class.
    g.EventSource = (_b = (_a = mod.EventSource) !== null && _a !== void 0 ? _a : mod.default) !== null && _b !== void 0 ? _b : mod;
}

class InvalidToken extends Error {
    constructor(message) {
        super(message);
        Object.setPrototypeOf(this, new.target.prototype);
        this.name = "InvalidToken";
    }
}
class InvalidHostId extends Error {
    constructor(message) {
        super(message);
        Object.setPrototypeOf(this, new.target.prototype);
        this.name = "InvalidHostId";
    }
}
class HostIdAlreadyInUse extends Error {
    constructor(message) {
        super(message);
        Object.setPrototypeOf(this, new.target.prototype);
        this.name = "HostIdAlreadyInUse";
    }
}
class InvalidClientOrHostId extends Error {
    constructor(message) {
        super(message);
        Object.setPrototypeOf(this, new.target.prototype);
        this.name = "InvalidClientOrHostId";
    }
}
class RelayUnreachable extends Error {
    constructor(message) {
        super(message);
        Object.setPrototypeOf(this, new.target.prototype);
        this.name = "RelayUnreachable";
    }
}
class RelayError extends Error {
    constructor(message) {
        super(message);
        Object.setPrototypeOf(this, new.target.prototype);
        this.name = "RelayError";
    }
}
class NetworkUnreachable extends Error {
    constructor(message) {
        super(message);
        Object.setPrototypeOf(this, new.target.prototype);
        this.name = "NetworkUnreachable";
    }
}
class NetworkError extends Error {
    constructor(responseCode, message) {
        super(message);
        this.responseCode = responseCode;
        Object.setPrototypeOf(this, new.target.prototype);
        this.name = "NetworkError";
    }
}

const REQUEST_OPTIONS = {
    method: 'POST',
};
const getRequestOptions = (body) => {
    if (body) {
        return Object.assign(Object.assign({}, REQUEST_OPTIONS), { headers: {
                'Content-Type': 'application/json',
            }, body: JSON.stringify(body) });
    }
    else {
        return REQUEST_OPTIONS;
    }
};
class NetworkClient {
    async post(url, queryParams, body, timeout) {
        if (queryParams && queryParams.length > 0) {
            url = `${url}?${queryParams.join('&')}`;
        }
        let response;
        try {
            response = timeout
                ? await this.fetchWithTimeout(url, Object.assign(Object.assign({}, getRequestOptions(body)), { timeout }))
                : await fetch(url, getRequestOptions(body));
        }
        catch (error) {
            throw new NetworkUnreachable(error);
        }
        if (response.status == 200) {
            return response.json();
        }
        else {
            throw new NetworkError(response.status, `${response.statusText}`);
        }
    }
    async get(url, queryParams, timeout, headers) {
        if (queryParams && queryParams.length > 0) {
            url = `${url}?${queryParams.join('&')}`;
        }
        let response;
        try {
            if (timeout) {
                response = await this.fetchWithTimeout(url, Object.assign({ timeout }, (headers ? { headers } : {})));
            }
            else if (headers) {
                response = await fetch(url, { headers });
            }
            else {
                response = await fetch(url);
            }
        }
        catch (error) {
            throw new NetworkUnreachable(error);
        }
        if (response.status == 200) {
            return response.json();
        }
        else {
            throw new NetworkError(response.status, `${response.statusText}`);
        }
    }
    async fetchWithTimeout(resource, options) {
        const { timeout = 8000 } = options;
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), timeout);
        const response = await fetch(resource, Object.assign(Object.assign({}, options), { signal: controller.signal }));
        clearTimeout(id);
        return response;
    }
}

class RelayClient {
    constructor(relayUrl, networkClient) {
        this.relayUrl = relayUrl;
        this.networkClient = networkClient !== null && networkClient !== void 0 ? networkClient : new NetworkClient();
    }
    async initHost(hostId) {
        try {
            const hostConfig = await this.networkClient.post(this.relayUrl, hostId ? ['action=host', `hostId=${hostId}`] : ['action=host']);
            return hostConfig;
        }
        catch (error) {
            if (error instanceof NetworkError) {
                if (error.responseCode == 400) {
                    throw new HostIdAlreadyInUse(error.message);
                }
                else {
                    throw new RelayError(error.message);
                }
            }
            else {
                throw new RelayUnreachable(error);
            }
        }
    }
    async initClient(hostId) {
        try {
            const clientConfig = await this.networkClient.post(this.relayUrl, [
                'action=join',
                `hostId=${hostId}`,
            ]);
            return clientConfig;
        }
        catch (error) {
            if (error instanceof NetworkError) {
                if (error.responseCode == 400) {
                    throw new InvalidHostId(error.message);
                }
                else {
                    throw new RelayError(error.message);
                }
            }
            else {
                throw new RelayUnreachable(error);
            }
        }
    }
    async sendMessage(token, message, sendUrl) {
        const url = sendUrl !== null && sendUrl !== void 0 ? sendUrl : this.relayUrl;
        try {
            const response = await this.networkClient.post(url, [`token=${token}`], message);
            return response;
        }
        catch (error) {
            if (error instanceof NetworkError) {
                if (error.responseCode == 400) {
                    throw new InvalidClientOrHostId(error.message);
                }
                else if (error.responseCode == 401) {
                    throw new InvalidToken(error.message);
                }
                else {
                    throw new RelayError(`${error.responseCode} ${error.message}`);
                }
            }
            else {
                throw new RelayUnreachable(error);
            }
        }
    }
    subscribeToMessages(token, messageHandler, relayErrorHandler, relayEventHandler, receiveUrl) {
        const url = receiveUrl !== null && receiveUrl !== void 0 ? receiveUrl : this.relayUrl;
        return new Promise((resolve, reject) => {
            let resolved = false;
            const stream = new EventSource(`${url}?token=${token}`);
            stream.onopen = () => {
                if (!resolved) {
                    resolve(stream);
                    resolved = true;
                }
            };
            stream.onerror = () => {
                if (!resolved) {
                    // error on connect
                    reject(new RelayError());
                    resolved = true;
                }
                else if (relayErrorHandler) {
                    relayErrorHandler(new RelayError());
                }
            };
            stream.addEventListener('message', (evt) => {
                const message = JSON.parse(evt.data);
                messageHandler(message);
            });
            if (relayEventHandler) {
                stream.addEventListener('relay_event', (evt) => {
                    const relayEvent = JSON.parse(evt.data);
                    relayEventHandler(relayEvent);
                });
            }
        });
    }
}

const RELAYS_LIST_URL = 'https://raw.githubusercontent.com/uhst/relays/main/list.json';
class RelayUrlsProvider {
    constructor(networkClient) {
        this.networkClient = networkClient !== null && networkClient !== void 0 ? networkClient : new NetworkClient();
    }
    async getRelayUrls(hostId) {
        const relays = await this.networkClient.get(RELAYS_LIST_URL);
        if (hostId) {
            // if hostId get all URLs for the hostId
            const prefix = hostId.split('-')[0];
            for (const relay of relays) {
                if (relay.prefix === prefix) {
                    return relay.urls;
                }
            }
            // there are no relays serving this prefix
            return [];
        }
        // if no hostId, get all URLs
        const urls = [];
        relays.forEach((x) => x.urls.forEach((url) => urls.push(url)));
        return urls;
    }
    async getBestRelayUrl(hostId) {
        const relayUrls = await this.getRelayUrls(hostId);
        return new Promise((resolve, reject) => {
            let resolved = false;
            let failed = 0;
            if (relayUrls.length === 0) {
                reject(new RelayUnreachable());
            }
            else {
                relayUrls
                    .sort(() => Math.random() - Math.random())
                    .slice(0, Math.min(relayUrls.length, 10))
                    .forEach(async (url) => {
                    try {
                        await this.networkClient.post(url, [
                            'action=ping',
                            `timestamp=${Date.now()}`,
                        ]);
                        if (!resolved) {
                            resolve(url);
                            resolved = true;
                        }
                    }
                    catch (e) {
                        failed++;
                        if (!resolved && failed == relayUrls.length) {
                            reject(e);
                        }
                    }
                });
            }
        });
    }
}

const DEFAULT_API_URL = 'https://api.uhst.io';
/**
 * Discovers signaling servers through the hosted UHST API
 * (https://api.uhst.io). Authenticates with an API key (`uhst_dev_...`) sent in
 * the `X-Api-Key` header. The API returns bare hostnames; this provider turns
 * them into HTTPS relay URLs.
 *
 * Using the API is entirely optional — a relay can still be reached directly by
 * passing its URL as `relayUrl`, without involving the API at all.
 */
class ApiRelayUrlsProvider {
    constructor(apiKey, apiUrl, networkClient) {
        this.apiKey = apiKey;
        this.apiUrl = (apiUrl !== null && apiUrl !== void 0 ? apiUrl : DEFAULT_API_URL).replace(/\/+$/, '');
        this.networkClient = networkClient !== null && networkClient !== void 0 ? networkClient : new NetworkClient();
    }
    relayUrlFromHostname(hostname) {
        return `https://${hostname}/`;
    }
    headers() {
        return { 'X-Api-Key': this.apiKey };
    }
    async getRelayUrls(hostId) {
        var _a;
        if (hostId) {
            // Resolve the single server that owns this host's prefix.
            const prefix = hostId.split('-')[0];
            try {
                const res = await this.networkClient.get(`${this.apiUrl}/v1/client/server`, [`prefix=${encodeURIComponent(prefix)}`], undefined, this.headers());
                return res && res.hostname
                    ? [this.relayUrlFromHostname(res.hostname)]
                    : [];
            }
            catch (_b) {
                // No server for this prefix (or the API is unreachable).
                return [];
            }
        }
        // No hostId: every available server, so the caller can pick the fastest.
        try {
            const res = await this.networkClient.get(`${this.apiUrl}/v1/client/server`, undefined, undefined, this.headers());
            const servers = (_a = res === null || res === void 0 ? void 0 : res.servers) !== null && _a !== void 0 ? _a : [];
            return servers
                .filter((s) => s && s.hostname)
                .map((s) => this.relayUrlFromHostname(s.hostname));
        }
        catch (_c) {
            return [];
        }
    }
    async getBestRelayUrl(hostId) {
        const relayUrls = await this.getRelayUrls(hostId);
        return new Promise((resolve, reject) => {
            let resolved = false;
            let failed = 0;
            if (relayUrls.length === 0) {
                reject(new RelayUnreachable());
            }
            else {
                const candidates = relayUrls
                    .sort(() => Math.random() - Math.random())
                    .slice(0, Math.min(relayUrls.length, 10));
                candidates.forEach(async (url) => {
                    try {
                        await this.networkClient.post(url, [
                            'action=ping',
                            `timestamp=${Date.now()}`,
                        ]);
                        if (!resolved) {
                            resolve(url);
                            resolved = true;
                        }
                    }
                    catch (e) {
                        failed++;
                        if (!resolved && failed === candidates.length) {
                            reject(e);
                        }
                    }
                });
            }
        });
    }
}

class ApiClient {
    constructor(relayClientProvider, relayUrlsProvider, options) {
        this.relayClientProvider = relayClientProvider;
        if (relayUrlsProvider) {
            this.relayUrlsProvider = relayUrlsProvider;
        }
        else if (options === null || options === void 0 ? void 0 : options.apiKey) {
            // Discover relays through the hosted UHST API.
            this.relayUrlsProvider = new ApiRelayUrlsProvider(options.apiKey, options.apiUrl);
        }
        else {
            // Fall back to the public relays directory.
            this.relayUrlsProvider = new RelayUrlsProvider();
        }
    }
    async initHost(hostId) {
        const relayUrl = await this.relayUrlsProvider.getBestRelayUrl(hostId);
        let hostConfiguration;
        let exception = new RelayUnreachable();
        try {
            this.relayClient = this.relayClientProvider.createRelayClient(relayUrl);
            hostConfiguration = await this.relayClient.initHost(hostId);
        }
        catch (e) {
            // handle network error here
            exception = e;
        }
        return new Promise((resolve, reject) => {
            if (hostConfiguration) {
                resolve(hostConfiguration);
            }
            else {
                reject(exception);
            }
        });
    }
    async initClient(hostId) {
        const relayUrls = await this.relayUrlsProvider.getRelayUrls(hostId);
        let clientConfiguration;
        let exception = new RelayUnreachable();
        for (const url of relayUrls) {
            try {
                this.relayClient = this.relayClientProvider.createRelayClient(url);
                clientConfiguration = await this.relayClient.initClient(hostId);
                break;
            }
            catch (e) {
                // handle network error here
                exception = e;
                if (e instanceof InvalidHostId) {
                    break;
                }
            }
        }
        return new Promise((resolve, reject) => {
            if (clientConfiguration) {
                resolve(clientConfiguration);
            }
            else {
                reject(exception);
            }
        });
    }
    sendMessage(token, message, sendUrl) {
        return this.relayClient.sendMessage(token, message, sendUrl);
    }
    subscribeToMessages(token, messageHandler, relayErrorHandler, relayEventHandler, receiveUrl) {
        return this.relayClient.subscribeToMessages(token, messageHandler, relayErrorHandler, relayEventHandler, receiveUrl);
    }
}

var PayloadType;
(function (PayloadType) {
    PayloadType["STRING"] = "string";
    PayloadType["BLOB"] = "blob";
})(PayloadType || (PayloadType = {}));
class RelayMessage {
    async setPayload(message) {
        switch (typeof message) {
            case "string":
                this.payload = message;
                this.payloadType = PayloadType.STRING;
                break;
            case "object":
                if (message instanceof Blob) {
                    this.payloadType = PayloadType.BLOB;
                    this.payload = await this.blobToBase64(message);
                }
                else {
                    throw Error("Unsupported message type.");
                }
                break;
            default:
                throw Error("Unsupported message type.");
        }
    }
    async getPayload() {
        switch (this.payloadType) {
            case PayloadType.STRING:
                return this.payload;
            case PayloadType.BLOB: {
                console.log(this.payload);
                const result = await fetch(this.payload).then(res => res.blob());
                return result;
            }
        }
    }
    blobToBase64(blob) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.readAsDataURL(blob);
            reader.onloadend = function () {
                resolve(reader.result);
            };
        });
    }
}

exports.RelayEventType = void 0;
(function (RelayEventType) {
    RelayEventType["CLIENT_CLOSED"] = "client_closed";
    RelayEventType["HOST_CLOSED"] = "host_closed";
})(exports.RelayEventType || (exports.RelayEventType = {}));
function isRelayEvent(obj) {
    return obj.eventType !== undefined;
}

class UhstHost {
    constructor(relayClient, socketProvider, requestedHostId, debug) {
        this.relayClient = relayClient;
        this.socketProvider = socketProvider;
        this.debug = debug;
        this._ee = new infEe.EventEmitter();
        this.clients = new Map();
        this.handleMessage = (message) => {
            const clientId = jwtDecode.jwtDecode(message.responseToken).clientId;
            let hostSocket = this.clients.get(clientId);
            if (!hostSocket) {
                const socket = this.socketProvider.createUhstSocket(this.relayClient, {
                    type: 'host',
                    token: message.responseToken,
                    sendUrl: this.config.sendUrl,
                    clientId,
                }, this.debug);
                if (this.debug) {
                    this._ee.emit('diagnostic', 'Host received client connection from clientId: ' + clientId);
                }
                this._ee.emit('connection', socket);
                this.clients.set(clientId, socket);
                hostSocket = socket;
            }
            hostSocket.handleMessage(message);
        };
        this.handleRelayEvent = (event) => {
            var _a;
            if (event.eventType === exports.RelayEventType.CLIENT_CLOSED) {
                const clientId = event.body;
                (_a = this.clients.get(clientId)) === null || _a === void 0 ? void 0 : _a.close();
                this.clients.delete(clientId);
            }
        };
        this.handleRelayError = () => {
            var _a;
            (_a = this.relayMessageStream) === null || _a === void 0 ? void 0 : _a.close();
            if (this.debug) {
                this._ee.emit('diagnostic', 'Host connection to relay dropped.');
            }
            this._ee.emit('error', new RelayError());
        };
        this.handleMessage = this.handleMessage.bind(this);
        this.init(requestedHostId);
    }
    get hostId() {
        return this.config.hostId;
    }
    async broadcast(message) {
        const envelope = {
            type: 'string',
            payload: message,
        };
        try {
            await this.relayClient.sendMessage(this.config.hostToken, envelope, this.config.sendUrl);
            if (this.debug) {
                this._ee.emit('diagnostic', 'Sent message ' + message);
            }
        }
        catch (error) {
            if (this.debug) {
                this._ee.emit('diagnostic', 'Failed sending message: ' + JSON.stringify(error));
            }
            this._ee.emit('error', error);
        }
    }
    on(eventName, handler) {
        this._ee.on(eventName, handler);
    }
    once(eventName, handler) {
        this._ee.once(eventName, handler);
    }
    off(eventName, handler) {
        this._ee.off(eventName, handler);
    }
    disconnect() {
        var _a;
        (_a = this.relayMessageStream) === null || _a === void 0 ? void 0 : _a.close();
    }
    async init(requestedHostId) {
        try {
            this.config = await this.relayClient.initHost(requestedHostId);
            if (this.debug) {
                this._ee.emit('diagnostic', 'Host configuration received from server.');
            }
            this.relayMessageStream = await this.relayClient.subscribeToMessages(this.config.hostToken, this.handleMessage, this.handleRelayError, this.handleRelayEvent, this.config.receiveUrl);
            if (this.debug) {
                this._ee.emit('diagnostic', 'Host subscribed to messages from server.');
            }
            this._ee.emit('ready');
        }
        catch (error) {
            this.relayMessageStream = undefined;
            if (this.debug) {
                this._ee.emit('diagnostic', 'Host message subscription failed: ' + JSON.stringify(error));
            }
            this._ee.emit('error', error);
        }
    }
}

/**
 * Message envelope `type` markers exchanged over the relay. Application
 * payloads keep the historical `"string"` type so they stay compatible with
 * relay broadcasts; the rest are control/signaling messages handled internally.
 */
const ENVELOPE = {
    /** An application message: `{ type: "string", payload }`. */
    MESSAGE: 'string',
    /** Sent by a client once connected so the host learns about it and can
     * initiate the WebRTC upgrade. */
    HELLO: 'uhst-hello',
    /** WebRTC SDP offer (host -> client). */
    OFFER: 'uhst-webrtc-offer',
    /** WebRTC SDP answer (client -> host). */
    ANSWER: 'uhst-webrtc-answer',
    /** WebRTC ICE candidate (either direction). */
    ICE: 'uhst-webrtc-ice',
};
const isRTCAvailable = () => typeof RTCPeerConnection !== 'undefined';
/**
 * A [[UhstSocket]] that always establishes a relay connection first and then,
 * transparently and automatically, tries to upgrade it to a direct WebRTC data
 * channel:
 *
 * - The **host** always attempts to upgrade every client that connects: as soon
 *   as a client announces itself it sends a WebRTC offer.
 * - The **client** answers any offer it receives and, once the data channel is
 *   open, application messages flow peer-to-peer.
 * - If WebRTC cannot be established (or later drops) the socket keeps/falls back
 *   to the relay, so messaging never breaks. Different clients of the same host
 *   can independently end up on WebRTC or the relay.
 *
 * The active transport is exposed via [[transport]] and the `transportchange`
 * event so the application can tell whether it is connected peer-to-peer or
 * through the relay.
 */
class AutoUpgradingSocket {
    constructor(relayClient, rtcConfiguration, params, webrtcEnabled, debug) {
        this.relayClient = relayClient;
        this.rtcConfiguration = rtcConfiguration;
        this.debug = debug;
        this._ee = new infEe.EventEmitter();
        this._transport = 'relay';
        this.remoteDescriptionSet = false;
        this.pendingCandidates = [];
        this.handleMessage = (message) => {
            var _a;
            const body = (_a = message.body) !== null && _a !== void 0 ? _a : {};
            switch (body.type) {
                case ENVELOPE.MESSAGE:
                    if (this.debug) {
                        this._ee.emit('diagnostic', 'Message received over relay: ' + body.payload);
                    }
                    this._ee.emit('message', body.payload);
                    break;
                case ENVELOPE.HELLO:
                    // A client announced itself; the host upgrade is kicked off from the
                    // constructor, nothing else to do here.
                    if (this.debug) {
                        this._ee.emit('diagnostic', 'Received client hello.');
                    }
                    break;
                case ENVELOPE.OFFER:
                    this.handleOffer(body.payload);
                    break;
                case ENVELOPE.ANSWER:
                    this.handleAnswer(body.payload);
                    break;
                case ENVELOPE.ICE:
                    this.handleRemoteIceCandidate(body.payload);
                    break;
                default:
                    if (this.debug) {
                        this._ee.emit('diagnostic', 'Ignoring unknown relay message: ' + JSON.stringify(body));
                    }
            }
        };
        this.handleRelayEvent = (event) => {
            if (event.eventType === exports.RelayEventType.HOST_CLOSED) {
                if (this.debug) {
                    this._ee.emit('diagnostic', 'Host disconnected from relay.');
                }
                this.close();
            }
        };
        this.handleRelayError = () => {
            if (this.debug) {
                this._ee.emit('diagnostic', 'Connection to relay dropped.');
            }
            this.close();
        };
        this.send = this.send.bind(this);
        this.close = this.close.bind(this);
        this.handleMessage = this.handleMessage.bind(this);
        this.webrtcEnabled = webrtcEnabled && isRTCAvailable();
        switch (params.type) {
            case 'client':
                this._remoteId = params.hostId;
                this.initClient(params.hostId);
                break;
            case 'host':
                this.token = params.token;
                this.sendUrl = params.sendUrl;
                this._remoteId = params.clientId;
                // The relay path is immediately usable; give the consumer a chance to
                // subscribe to "open" before it fires.
                setTimeout(() => {
                    this._ee.emit('open');
                    // The host always attempts to upgrade each client to WebRTC.
                    this.startHostUpgrade();
                });
                break;
            default:
                throw Error('Unsupported Socket Parameters Type');
        }
    }
    get remoteId() {
        return this._remoteId;
    }
    get transport() {
        return this._transport;
    }
    on(eventName, handler) {
        this._ee.on(eventName, handler);
    }
    once(eventName, handler) {
        this._ee.once(eventName, handler);
    }
    off(eventName, handler) {
        this._ee.off(eventName, handler);
    }
    async send(message) {
        var _a;
        // Prefer the direct WebRTC data channel when it is open.
        if (this._transport === 'webrtc' && ((_a = this.dataChannel) === null || _a === void 0 ? void 0 : _a.readyState) === 'open') {
            try {
                this.dataChannel.send(message);
                if (this.debug) {
                    this._ee.emit('diagnostic', 'Sent message over WebRTC: ' + message);
                }
                return;
            }
            catch (error) {
                // Fall through to the relay if the data channel send fails.
                if (this.debug) {
                    this._ee.emit('diagnostic', 'WebRTC send failed, falling back to relay: ' + JSON.stringify(error));
                }
                this.downgrade();
            }
        }
        await this.sendOverRelay(ENVELOPE.MESSAGE, message);
    }
    close() {
        var _a, _b;
        (_a = this.relayMessageStream) === null || _a === void 0 ? void 0 : _a.close();
        this.relayMessageStream = undefined;
        try {
            (_b = this.connection) === null || _b === void 0 ? void 0 : _b.close();
        }
        catch (_c) {
            // ignore
        }
        this._ee.emit('close');
    }
    async sendOverRelay(type, payload) {
        const envelope = { type, payload };
        try {
            await this.relayClient.sendMessage(this.token, envelope, this.sendUrl);
            if (this.debug && type === ENVELOPE.MESSAGE) {
                this._ee.emit('diagnostic', 'Sent message over relay: ' + payload);
            }
        }
        catch (error) {
            if (this.debug) {
                this._ee.emit('diagnostic', 'Failed sending over relay: ' + JSON.stringify(error));
            }
            this._ee.emit('error', error);
        }
    }
    async initClient(hostId) {
        try {
            const config = await this.relayClient.initClient(hostId);
            if (this.debug) {
                this._ee.emit('diagnostic', 'Client configuration received from server.');
            }
            this.token = config.clientToken;
            this.sendUrl = config.sendUrl;
            this.relayMessageStream = await this.relayClient.subscribeToMessages(config.clientToken, this.handleMessage, this.handleRelayError, this.handleRelayEvent, config.receiveUrl);
            if (this.debug) {
                this._ee.emit('diagnostic', 'Client subscribed to messages from server.');
            }
            // The relay connection is ready; announce ourselves so the host can
            // attempt a WebRTC upgrade, then let the consumer start sending.
            await this.sendOverRelay(ENVELOPE.HELLO, null);
            this._ee.emit('open');
        }
        catch (error) {
            this.relayMessageStream = undefined;
            if (this.debug) {
                this._ee.emit('diagnostic', 'Client failed: ' + JSON.stringify(error));
            }
            this._ee.emit('error', error);
        }
    }
    // --- WebRTC upgrade -------------------------------------------------------
    createConnection() {
        const connection = new RTCPeerConnection(this.rtcConfiguration);
        connection.onicecandidate = (ev) => {
            if (ev.candidate) {
                void this.sendOverRelay(ENVELOPE.ICE, ev.candidate);
            }
        };
        connection.onconnectionstatechange = () => {
            const state = connection.connectionState;
            if (this.debug) {
                this._ee.emit('diagnostic', 'WebRTC connection state: ' + state);
            }
            if (state === 'failed' || state === 'closed' || state === 'disconnected') {
                // Lost the peer-to-peer path; the relay remains open as a fallback.
                this.downgrade();
            }
        };
        return connection;
    }
    /** Host side: proactively offer a WebRTC upgrade to the client. */
    async startHostUpgrade() {
        if (!this.webrtcEnabled) {
            return;
        }
        try {
            this.connection = this.createConnection();
            this.dataChannel = this.connection.createDataChannel('uhst');
            this.configureDataChannel();
            const offer = await this.connection.createOffer();
            await this.connection.setLocalDescription(offer);
            await this.sendOverRelay(ENVELOPE.OFFER, offer);
            if (this.debug) {
                this._ee.emit('diagnostic', 'Host sent WebRTC offer.');
            }
        }
        catch (error) {
            if (this.debug) {
                this._ee.emit('diagnostic', 'Host WebRTC upgrade failed, staying on relay: ' + JSON.stringify(error));
            }
        }
    }
    /** Client side: answer an offer received from the host. */
    async handleOffer(offer) {
        if (!this.webrtcEnabled) {
            return;
        }
        try {
            if (!this.connection) {
                this.connection = this.createConnection();
            }
            this.connection.ondatachannel = (event) => {
                this.dataChannel = event.channel;
                this.configureDataChannel();
            };
            await this.connection.setRemoteDescription(offer);
            this.remoteDescriptionSet = true;
            this.flushPendingCandidates();
            const answer = await this.connection.createAnswer();
            await this.connection.setLocalDescription(answer);
            await this.sendOverRelay(ENVELOPE.ANSWER, answer);
            if (this.debug) {
                this._ee.emit('diagnostic', 'Client answered WebRTC offer.');
            }
        }
        catch (error) {
            if (this.debug) {
                this._ee.emit('diagnostic', 'Client WebRTC upgrade failed, staying on relay: ' + JSON.stringify(error));
            }
        }
    }
    /** Host side: apply the client's answer. */
    async handleAnswer(answer) {
        if (!this.connection) {
            return;
        }
        try {
            await this.connection.setRemoteDescription(answer);
            this.remoteDescriptionSet = true;
            this.flushPendingCandidates();
        }
        catch (error) {
            if (this.debug) {
                this._ee.emit('diagnostic', 'Failed applying WebRTC answer: ' + JSON.stringify(error));
            }
        }
    }
    handleRemoteIceCandidate(candidate) {
        if (!this.connection) {
            return;
        }
        this.pendingCandidates.push(candidate);
        this.flushPendingCandidates();
    }
    flushPendingCandidates() {
        if (!this.connection || !this.remoteDescriptionSet) {
            return;
        }
        while (this.pendingCandidates.length > 0) {
            const candidate = this.pendingCandidates.shift();
            if (candidate) {
                void this.connection.addIceCandidate(candidate);
            }
        }
    }
    configureDataChannel() {
        if (!this.dataChannel) {
            return;
        }
        this.dataChannel.onopen = () => {
            this.upgrade();
        };
        this.dataChannel.onclose = () => {
            if (this.debug) {
                this._ee.emit('diagnostic', 'WebRTC data channel closed.');
            }
            this.downgrade();
        };
        this.dataChannel.onmessage = (event) => {
            if (this.debug) {
                this._ee.emit('diagnostic', 'Message received over WebRTC: ' + event.data);
            }
            this._ee.emit('message', event.data);
        };
    }
    upgrade() {
        if (this._transport === 'webrtc') {
            return;
        }
        this._transport = 'webrtc';
        if (this.debug) {
            this._ee.emit('diagnostic', 'Connection upgraded to WebRTC.');
        }
        this._ee.emit('transportchange', 'webrtc');
    }
    downgrade() {
        if (this._transport === 'relay') {
            return;
        }
        this._transport = 'relay';
        if (this.debug) {
            this._ee.emit('diagnostic', 'Connection fell back to the relay.');
        }
        this._ee.emit('transportchange', 'relay');
    }
}

/**
 * Default [[UhstSocketProvider]]. Produces [[AutoUpgradingSocket]]s, which start
 * on the relay and automatically try to upgrade each connection to a direct
 * WebRTC data channel, falling back to the relay when WebRTC is unavailable.
 */
class AutoUpgradingSocketProvider {
    constructor(configuration, webrtcEnabled = true) {
        this.rtcConfiguration = configuration !== null && configuration !== void 0 ? configuration : {
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:global.stun.twilio.com:3478' },
            ],
        };
        this.webrtcEnabled = webrtcEnabled;
    }
    createUhstSocket(relayClient, params, debug) {
        return new AutoUpgradingSocket(relayClient, this.rtcConfiguration, params, this.webrtcEnabled, debug);
    }
}

class RelayClientProvider {
    createRelayClient(relayUrl) {
        return new RelayClient(relayUrl);
    }
}

class UHST {
    constructor(options = {}) {
        var _a, _b, _c;
        this.debug = (_a = options.debug) !== null && _a !== void 0 ? _a : false;
        if (options.relayClient) {
            this.relayClient = options.relayClient;
        }
        else if (options.relayUrl) {
            this.relayClient = new RelayClient(options.relayUrl);
        }
        else {
            this.relayClient = new ApiClient(new RelayClientProvider(), undefined, {
                apiKey: options.apiKey,
                apiUrl: options.apiUrl,
            });
        }
        this.socketProvider = (_b = options.socketProvider) !== null && _b !== void 0 ? _b : new AutoUpgradingSocketProvider(options.rtcConfiguration, (_c = options.webrtc) !== null && _c !== void 0 ? _c : true);
    }
    join(hostId) {
        return this.socketProvider.createUhstSocket(this.relayClient, { type: "client", hostId }, this.debug);
    }
    host(hostId) {
        return new UhstHost(this.relayClient, this.socketProvider, hostId, this.debug);
    }
}

class RelaySocket {
    constructor(relayClient, params, debug) {
        this.relayClient = relayClient;
        this.debug = debug;
        this._ee = new infEe.EventEmitter();
        this.handleMessage = (message) => {
            const payload = message.body.payload;
            if (this.debug) {
                this._ee.emit('diagnostic', 'Message received: ' + payload);
            }
            this._ee.emit('message', payload);
        };
        this.handleRelayEvent = (event) => {
            if (event.eventType === exports.RelayEventType.HOST_CLOSED) {
                if (this.debug) {
                    this._ee.emit('diagnostic', 'Host disconnected from relay.');
                }
                this.close();
            }
        };
        this.handleRelayError = () => {
            if (this.debug) {
                this._ee.emit('diagnostic', 'Client connection to relay dropped.');
            }
            this.close();
        };
        this.send = this.send.bind(this);
        this.handleMessage = this.handleMessage.bind(this);
        this.close = this.close.bind(this);
        switch (params.type) {
            case 'client':
                // will connect to host
                this.initClient(params.hostId);
                this._remoteId = params.hostId;
                break;
            case 'host':
                // client connected
                this.token = params.token;
                this.sendUrl = params.sendUrl;
                this._remoteId = params.clientId;
                // give consumer a chance to subscribe to open event
                setTimeout(() => {
                    this._ee.emit('open');
                });
                break;
            default:
                throw Error('Unsupported Socket Parameters Type');
        }
    }
    get remoteId() {
        return this._remoteId;
    }
    get transport() {
        return 'relay';
    }
    on(eventName, handler) {
        this._ee.on(eventName, handler);
    }
    once(eventName, handler) {
        this._ee.once(eventName, handler);
    }
    off(eventName, handler) {
        this._ee.off(eventName, handler);
    }
    async send(message) {
        const envelope = {
            type: 'string',
            payload: message,
        };
        try {
            await this.relayClient.sendMessage(this.token, envelope, this.sendUrl);
            if (this.debug) {
                this._ee.emit('diagnostic', 'Sent message ' + message);
            }
        }
        catch (error) {
            if (this.debug) {
                this._ee.emit('diagnostic', 'Failed sending message: ' + JSON.stringify(error));
            }
            this._ee.emit('error', error);
        }
    }
    close() {
        var _a;
        (_a = this.relayMessageStream) === null || _a === void 0 ? void 0 : _a.close();
        this._ee.emit('close');
    }
    async initClient(hostId) {
        try {
            const config = await this.relayClient.initClient(hostId);
            if (this.debug) {
                this._ee.emit('diagnostic', 'Client configuration received from server.');
            }
            this.token = config.clientToken;
            this.sendUrl = config.sendUrl;
            this.relayMessageStream = await this.relayClient.subscribeToMessages(config.clientToken, this.handleMessage, this.handleRelayError, this.handleRelayEvent, config.receiveUrl);
            if (this.debug) {
                this._ee.emit('diagnostic', 'Client subscribed to messages from server.');
            }
            this._ee.emit('open');
        }
        catch (error) {
            this.relayMessageStream = undefined;
            if (this.debug) {
                this._ee.emit('diagnostic', 'Client failed: ' + JSON.stringify(error));
            }
            this._ee.emit('error', error);
        }
    }
}

class RelaySocketProvider {
    createUhstSocket(relayClient, params, debug) {
        return new RelaySocket(relayClient, params, debug);
    }
}

class WebRTCSocket {
    constructor(relayClient, configuration, params, debug) {
        this.relayClient = relayClient;
        this.configuration = configuration;
        this.debug = debug;
        this._ee = new infEe.EventEmitter();
        this._pendingCandidates = [];
        this._offerAccepted = false;
        this.send = this.send.bind(this);
        this.processIceCandidates = this.processIceCandidates.bind(this);
        this.initClient = this.initClient.bind(this);
        this.initHost = this.initHost.bind(this);
        this.handleIceCandidate = this.handleIceCandidate.bind(this);
        this.handleConnectionStateChange = this.handleConnectionStateChange.bind(this);
        this.configureDataChannel = this.configureDataChannel.bind(this);
        this.createConnection = this.createConnection.bind(this);
        this.handleMessage = this.handleMessage.bind(this);
        this.close = this.close.bind(this);
        this.connection = this.createConnection();
        switch (params.type) {
            case "client":
                // will connect to host
                this.initClient(params.hostId);
                this._remoteId = params.hostId;
                break;
            case "host":
                // will connect to client
                this.token = params.token;
                this.sendUrl = params.sendUrl;
                this._remoteId = params.clientId;
                break;
            default:
                throw Error("Unsupported Socket Parameters Type");
        }
    }
    get remoteId() {
        return this._remoteId;
    }
    get transport() {
        return 'webrtc';
    }
    on(eventName, handler) {
        this._ee.on(eventName, handler);
    }
    once(eventName, handler) {
        this._ee.once(eventName, handler);
    }
    off(eventName, handler) {
        this._ee.off(eventName, handler);
    }
    send(message) {
        if (this.debug) {
            this._ee.emit("diagnostic", "Sent message on data channel: " + message);
        }
        this.dataChannel.send(message);
        return Promise.resolve();
    }
    close() {
        this.connection.close();
    }
    handleMessage(message) {
        if (message.body.type === "offer") {
            if (this.debug) {
                this._ee.emit("diagnostic", "Received offer: " + JSON.stringify(message.body));
            }
            this.initHost(message.body);
        }
        else if (message.body.type === "answer") {
            if (this.debug) {
                this._ee.emit("diagnostic", "Received answer: " + JSON.stringify(message.body));
            }
            this.connection.setRemoteDescription(message.body);
            this._offerAccepted = true;
            this.processIceCandidates();
        }
        else {
            if (this.debug) {
                this._ee.emit("diagnostic", "Received ICE Candidates: " + JSON.stringify(message.body));
            }
            this._pendingCandidates.push(message.body);
            this.processIceCandidates();
        }
    }
    createConnection() {
        const connection = new RTCPeerConnection(this.configuration);
        connection.onconnectionstatechange = this.handleConnectionStateChange;
        connection.onicecandidate = this.handleIceCandidate;
        return connection;
    }
    configureDataChannel() {
        this.dataChannel.onopen = () => {
            if (this.debug) {
                this._ee.emit("diagnostic", "Data channel opened.");
            }
            if (this.relayMessageStream) {
                if (this.debug) {
                    this._ee.emit("diagnostic", "Closing RELAY message stream.");
                }
                this.relayMessageStream.close();
            }
            this._ee.emit("open");
        };
        this.dataChannel.onclose = () => {
            if (this.debug) {
                this._ee.emit("diagnostic", "Data channel closed.");
            }
            this._ee.emit("close");
        };
        this.dataChannel.onmessage = (event) => {
            if (this.debug) {
                this._ee.emit("diagnostic", "Message received on data channel: " + event.data);
            }
            this._ee.emit("message", event.data);
        };
    }
    handleConnectionStateChange(_ev) {
        switch (this.connection.connectionState) {
            case "connected":
                // The connection has become fully connected
                if (this.debug) {
                    this._ee.emit("diagnostic", "WebRTC connection established.");
                }
                break;
            case "disconnected":
                if (this.debug) {
                    this._ee.emit("diagnostic", "WebRTC connection disconnected.");
                }
                break;
            case "failed":
                if (this.debug) {
                    this._ee.emit("diagnostic", "WebRTC connection failed.");
                }
                // One or more transports has terminated unexpectedly or in an error
                break;
            case "closed":
                if (this.debug) {
                    this._ee.emit("diagnostic", "WebRTC connection closed.");
                }
                // The connection has been closed
                break;
        }
    }
    handleIceCandidate(ev) {
        if (ev.candidate) {
            if (this.debug) {
                this._ee.emit("diagnostic", "Sending ICE candidate: " + JSON.stringify(ev.candidate));
            }
            this.relayClient.sendMessage(this.token, ev.candidate, this.sendUrl).catch((error) => {
                if (this.debug) {
                    this._ee.emit("diagnostic", "Failed sending ICE candidate: " + JSON.stringify(error));
                }
                this._ee.emit("error", error);
            });
        }
        else {
            if (this.debug) {
                this._ee.emit("diagnostic", "ICE gathering completed.");
            }
        }
    }
    async initHost(description) {
        this.connection.ondatachannel = (event) => {
            if (this.debug) {
                this._ee.emit("diagnostic", "Received new data channel: " + JSON.stringify(event.channel));
            }
            this.dataChannel = event.channel;
            this.configureDataChannel();
        };
        await this.connection.setRemoteDescription(description);
        if (this.debug) {
            this._ee.emit("diagnostic", "Set remote description on host: " + JSON.stringify(description));
        }
        const answer = await this.connection.createAnswer();
        this.relayClient.sendMessage(this.token, answer, this.sendUrl).then(() => {
            if (this.debug) {
                this._ee.emit("diagnostic", "Host sent offer answer: " + JSON.stringify(answer));
            }
        }).catch((error) => {
            if (this.debug) {
                this._ee.emit("diagnostic", "Host failed responding to offer:" + JSON.stringify(error));
            }
            this._ee.emit("error", error);
        });
        await this.connection.setLocalDescription(answer);
        if (this.debug) {
            this._ee.emit("diagnostic", "Local description set to offer answer on host.");
        }
        this._offerAccepted = true;
        this.processIceCandidates();
    }
    async initClient(hostId) {
        try {
            this.dataChannel = this.connection.createDataChannel("uhst");
            if (this.debug) {
                this._ee.emit("diagnostic", "Data channel created on client.");
            }
            this.configureDataChannel();
            const config = await this.relayClient.initClient(hostId);
            if (this.debug) {
                this._ee.emit("diagnostic", "Client configuration received from server.");
            }
            this.token = config.clientToken;
            this.sendUrl = config.sendUrl;
            this.relayMessageStream = await this.relayClient.subscribeToMessages(config.clientToken, this.handleMessage, undefined, undefined, config.receiveUrl);
            if (this.debug) {
                this._ee.emit("diagnostic", "Client subscribed to messages from server.");
            }
            const offer = await this.connection.createOffer();
            this.relayClient.sendMessage(this.token, offer, this.sendUrl).then(() => {
                if (this.debug) {
                    this._ee.emit("diagnostic", "Client offer sent to host: " + JSON.stringify(offer));
                }
            }).catch((error) => {
                if (this.debug) {
                    this._ee.emit("diagnostic", "Client failed: " + JSON.stringify(error));
                }
                this._ee.emit("error", error);
            });
            await this.connection.setLocalDescription(offer);
            if (this.debug) {
                this._ee.emit("diagnostic", "Local description set on client.");
            }
        }
        catch (error) {
            if (this.debug) {
                this._ee.emit("diagnostic", "Client failed: " + JSON.stringify(error));
            }
            this._ee.emit("error", error);
        }
    }
    processIceCandidates() {
        if (this._offerAccepted) {
            if (this.debug) {
                this._ee.emit("diagnostic", "Offer accepted, processing cached ICE candidates.");
            }
            while (this._pendingCandidates.length > 0) {
                const candidate = this._pendingCandidates.pop();
                if (candidate) {
                    this.connection.addIceCandidate(candidate);
                    if (this.debug) {
                        this._ee.emit("diagnostic", "Added ICE candidate: " + JSON.stringify(candidate));
                    }
                }
            }
        }
    }
}

class WebRTCSocketProvider {
    constructor(configuration) {
        this.rtcConfiguration = configuration !== null && configuration !== void 0 ? configuration : { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:global.stun.twilio.com:3478" }] };
    }
    createUhstSocket(relayClient, params, debug) {
        return new WebRTCSocket(relayClient, this.rtcConfiguration, params, debug);
    }
}

exports.ApiClient = ApiClient;
exports.ApiRelayUrlsProvider = ApiRelayUrlsProvider;
exports.AutoUpgradingSocket = AutoUpgradingSocket;
exports.AutoUpgradingSocketProvider = AutoUpgradingSocketProvider;
exports.HostIdAlreadyInUse = HostIdAlreadyInUse;
exports.InvalidClientOrHostId = InvalidClientOrHostId;
exports.InvalidHostId = InvalidHostId;
exports.InvalidToken = InvalidToken;
exports.NetworkClient = NetworkClient;
exports.NetworkError = NetworkError;
exports.NetworkUnreachable = NetworkUnreachable;
exports.RelayClientProvider = RelayClientProvider;
exports.RelayError = RelayError;
exports.RelayMessage = RelayMessage;
exports.RelaySocketProvider = RelaySocketProvider;
exports.RelayUnreachable = RelayUnreachable;
exports.RelayUrlsProvider = RelayUrlsProvider;
exports.UHST = UHST;
exports.WebRTCSocketProvider = WebRTCSocketProvider;
exports.isRelayEvent = isRelayEvent;
