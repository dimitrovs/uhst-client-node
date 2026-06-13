import { NetworkClient } from './NetworkClient';
import { RelayUrlsResolver } from './contracts/RelayUrlsResolver';
/**
 * Discovers signaling servers through the hosted UHST API
 * (https://api.uhst.io). Authenticates with an API key (`uhst_dev_...`) sent in
 * the `X-Api-Key` header. The API returns bare hostnames; this provider turns
 * them into HTTPS relay URLs.
 *
 * Using the API is entirely optional — a relay can still be reached directly by
 * passing its URL as `relayUrl`, without involving the API at all.
 */
export declare class ApiRelayUrlsProvider implements RelayUrlsResolver {
    private apiKey;
    networkClient: NetworkClient;
    private apiUrl;
    constructor(apiKey: string, apiUrl?: string, networkClient?: NetworkClient);
    private relayUrlFromHostname;
    private headers;
    getRelayUrls(hostId?: string): Promise<string[]>;
    getBestRelayUrl(hostId?: string): Promise<string>;
}
