import { MessageHandler, MessageStream, RelayEventHandler, UhstRelayClient } from './contracts/UhstRelayClient';
import { HostConfiguration, ClientConfiguration } from './models';
import { RelayUrlsResolver } from './contracts/RelayUrlsResolver';
import { RelayClient } from './RelayClient';
import { RelayClientProvider } from './RelayClientProvider';
export interface ApiClientOptions {
    /** API key (`uhst_dev_...`) for the hosted UHST API. */
    apiKey?: string;
    /** Override the API base URL (defaults to https://api.uhst.io). */
    apiUrl?: string;
}
export declare class ApiClient implements UhstRelayClient {
    private relayClientProvider;
    relayUrlsProvider: RelayUrlsResolver;
    relayClient: RelayClient;
    constructor(relayClientProvider: RelayClientProvider, relayUrlsProvider?: RelayUrlsResolver, options?: ApiClientOptions);
    initHost(hostId?: string): Promise<HostConfiguration>;
    initClient(hostId: string): Promise<ClientConfiguration>;
    sendMessage(token: string, message: any, sendUrl?: string): Promise<any>;
    subscribeToMessages(token: string, messageHandler: MessageHandler, relayErrorHandler: Function, relayEventHandler: RelayEventHandler, receiveUrl?: string): Promise<MessageStream>;
}
