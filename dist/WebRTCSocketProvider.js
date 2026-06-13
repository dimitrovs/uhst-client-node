import { WebRTCSocket } from "./WebRTCSocket";
export class WebRTCSocketProvider {
    constructor(configuration) {
        this.rtcConfiguration = configuration !== null && configuration !== void 0 ? configuration : { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:global.stun.twilio.com:3478" }] };
    }
    createUhstSocket(relayClient, params, debug) {
        return new WebRTCSocket(relayClient, this.rtcConfiguration, params, debug);
    }
}
//# sourceMappingURL=WebRTCSocketProvider.js.map