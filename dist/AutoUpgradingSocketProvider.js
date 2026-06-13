import { AutoUpgradingSocket } from './AutoUpgradingSocket';
/**
 * Default [[UhstSocketProvider]]. Produces [[AutoUpgradingSocket]]s, which start
 * on the relay and automatically try to upgrade each connection to a direct
 * WebRTC data channel, falling back to the relay when WebRTC is unavailable.
 */
export class AutoUpgradingSocketProvider {
    constructor(configuration, webrtcEnabled = true) {
        this.rtcConfiguration = configuration !== null && configuration !== void 0 ? configuration : {
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:global.stun.twilio.com:3478' },
            ],
        };
        this.webrtcEnabled = webrtcEnabled;
    }
    createUhstSocket(relayClient, params, debug) {
        return new AutoUpgradingSocket(relayClient, this.rtcConfiguration, params, this.webrtcEnabled, debug);
    }
}
//# sourceMappingURL=AutoUpgradingSocketProvider.js.map