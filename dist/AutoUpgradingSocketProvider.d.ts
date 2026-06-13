import { UhstRelayClient } from './contracts/UhstRelayClient';
import { UhstSocket } from './contracts/UhstSocket';
import { UhstSocketProvider } from './contracts/UhstSocketProvider';
import { ClientSocketParams, HostSocketParams } from './models';
/**
 * Default [[UhstSocketProvider]]. Produces [[AutoUpgradingSocket]]s, which start
 * on the relay and automatically try to upgrade each connection to a direct
 * WebRTC data channel, falling back to the relay when WebRTC is unavailable.
 */
export declare class AutoUpgradingSocketProvider implements UhstSocketProvider {
    /**
     * Passed to every `RTCPeerConnection`. Most importantly allows specifying
     * `iceServers` for NAT traversal.
     */
    rtcConfiguration: RTCConfiguration;
    /**
     * Whether to attempt WebRTC upgrades at all. When false (or when no WebRTC
     * implementation is available) every connection stays on the relay.
     */
    webrtcEnabled: boolean;
    constructor(configuration?: RTCConfiguration, webrtcEnabled?: boolean);
    createUhstSocket(relayClient: UhstRelayClient, params: ClientSocketParams | HostSocketParams, debug: boolean): UhstSocket;
}
