import { NetworkClient } from './NetworkClient';
import { RelayUrlsResolver } from './contracts/RelayUrlsResolver';
export declare class RelayUrlsProvider implements RelayUrlsResolver {
    networkClient: NetworkClient;
    constructor(networkClient?: NetworkClient);
    getRelayUrls(hostId?: string): Promise<string[]>;
    getBestRelayUrl(hostId?: string): Promise<string>;
}
