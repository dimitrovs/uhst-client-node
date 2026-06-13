import './polyfill';
import { UhstRelayClient, MessageHandler, MessageStream, RelayEventHandler } from './contracts/UhstRelayClient';
import { ClientConfiguration, HostConfiguration } from './models';
import { NetworkClient } from './NetworkClient';
export declare class RelayClient implements UhstRelayClient {
    private relayUrl;
    networkClient: NetworkClient;
    constructor(relayUrl: string, networkClient?: NetworkClient);
    initHost(hostId?: string): Promise<HostConfiguration>;
    initClient(hostId: string): Promise<ClientConfiguration>;
    sendMessage(token: string, message: any, sendUrl?: string): Promise<any>;
    subscribeToMessages(token: string, messageHandler: MessageHandler, relayErrorHandler: Function, relayEventHandler?: RelayEventHandler, receiveUrl?: string): Promise<MessageStream>;
}
