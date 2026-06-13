import { UhstRelayClient } from "./contracts/UhstRelayClient";
import { UhstSocket } from "./contracts/UhstSocket";
import { UhstSocketProvider } from "./contracts/UhstSocketProvider";
import { ClientSocketParams, HostSocketParams } from "./models";
export declare class WebRTCSocketProvider implements UhstSocketProvider {
    /**
     * Used when instantiating the WebRTC connection.
     * Most importantly allows specifying iceServers for NAT
     * traversal.
     * */
    rtcConfiguration: RTCConfiguration;
    constructor(configuration?: RTCConfiguration);
    createUhstSocket(relayClient: UhstRelayClient, params: ClientSocketParams | HostSocketParams, debug: boolean): UhstSocket;
}
