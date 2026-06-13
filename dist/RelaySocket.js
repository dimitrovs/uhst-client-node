import { EventEmitter } from 'inf-ee';
import { RelayEventType } from './models';
export class RelaySocket {
    constructor(relayClient, params, debug) {
        this.relayClient = relayClient;
        this.debug = debug;
        this._ee = new EventEmitter();
        this.handleMessage = (message) => {
            const payload = message.body.payload;
            if (this.debug) {
                this._ee.emit('diagnostic', 'Message received: ' + payload);
            }
            this._ee.emit('message', payload);
        };
        this.handleRelayEvent = (event) => {
            if (event.eventType === RelayEventType.HOST_CLOSED) {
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
//# sourceMappingURL=RelaySocket.js.map