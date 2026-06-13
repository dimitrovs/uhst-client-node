import { RelayUrlsProvider } from './RelayUrlsProvider';
import { ApiRelayUrlsProvider } from './ApiRelayUrlsProvider';
import { InvalidHostId, RelayUnreachable } from './UhstErrors';
export class ApiClient {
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
//# sourceMappingURL=ApiClient.js.map