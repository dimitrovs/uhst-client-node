import './polyfill';
import { InvalidToken, InvalidHostId, HostIdAlreadyInUse, RelayError, RelayUnreachable, InvalidClientOrHostId, NetworkError, } from './UhstErrors';
import { NetworkClient } from './NetworkClient';
export class RelayClient {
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
//# sourceMappingURL=RelayClient.js.map