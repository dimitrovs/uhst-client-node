import { jwtDecode } from 'jwt-decode';
import { EventEmitter } from 'inf-ee';
import { RelayEventType, } from './models';
import { RelayError } from './UhstErrors';
export class UhstHost {
    constructor(relayClient, socketProvider, requestedHostId, debug) {
        this.relayClient = relayClient;
        this.socketProvider = socketProvider;
        this.debug = debug;
        this._ee = new EventEmitter();
        this.clients = new Map();
        this.handleMessage = (message) => {
            const clientId = jwtDecode(message.responseToken).clientId;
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
            if (event.eventType === RelayEventType.CLIENT_CLOSED) {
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
//# sourceMappingURL=UhstHost.js.map