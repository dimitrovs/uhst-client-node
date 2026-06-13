import { UhstRelayClient } from "./contracts/UhstRelayClient";
import { UhstSocket } from "./contracts/UhstSocket";
import { UhstSocketProvider } from "./contracts/UhstSocketProvider";
import { UhstHost } from "./UhstHost";
export interface UhstOptions {
    socketProvider?: UhstSocketProvider;
    /**
     * Relay client for communication with the relay,
     * normally used for testing or if implementing
     * [[UhstRelayClient | custom  protocol]].
     * If both [[relayClient]] and [[relayUrl]] are
     * defined, then [[relayClient]] will be used.
     */
    relayClient?: UhstRelayClient;
    /**
     * Url to a server implementing the UHST relay protocol. All
     * clients connecting to the same hostId must use the same
     * relayUrl as the host.
     * If not defined and [[relayClient]] is also not defined, then
     * this library will connect to a random public relay.
     * If no relayUrl is specified on the host then the library will
     * automatically use the same random public relay for all clients
     * connecting to the same hostId.
     */
    relayUrl?: string;
    /**
     * API key (`uhst_dev_...`) for the hosted UHST API. When provided and no
     * explicit [[relayUrl]]/[[relayClient]] is given, the library discovers
     * signaling servers through the API (https://api.uhst.io) instead of the
     * public relays directory.
     */
    apiKey?: string;
    /**
     * Override the base URL of the hosted UHST API. Defaults to
     * https://api.uhst.io. Only used together with [[apiKey]].
     */
    apiUrl?: string;
    /**
     * Whether the host should automatically try to upgrade each client
     * connection from the relay to a direct WebRTC data channel (falling back
     * to the relay when WebRTC is unavailable). Defaults to true.
     */
    webrtc?: boolean;
    /**
     * Configuration passed to every `RTCPeerConnection`, most importantly
     * `iceServers` for NAT traversal. Only used when [[webrtc]] is enabled.
     */
    rtcConfiguration?: RTCConfiguration;
    /**
     * Set to true and subscribe to "diagnostic" to receive events
     * from [[UhstSocket]].
     */
    debug?: boolean;
}
export declare class UHST {
    private relayClient;
    private debug;
    private socketProvider;
    constructor(options?: UhstOptions);
    join(hostId: string): UhstSocket;
    host(hostId?: string): UhstHost;
}
