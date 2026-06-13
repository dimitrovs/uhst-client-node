import { RelayClient } from "./RelayClient";
import { ApiClient } from "./ApiClient";
import { UhstHost } from "./UhstHost";
import { AutoUpgradingSocketProvider } from "./AutoUpgradingSocketProvider";
import { RelayClientProvider } from "./RelayClientProvider";
export class UHST {
    constructor(options = {}) {
        var _a, _b, _c;
        this.debug = (_a = options.debug) !== null && _a !== void 0 ? _a : false;
        if (options.relayClient) {
            this.relayClient = options.relayClient;
        }
        else if (options.relayUrl) {
            this.relayClient = new RelayClient(options.relayUrl);
        }
        else {
            this.relayClient = new ApiClient(new RelayClientProvider(), undefined, {
                apiKey: options.apiKey,
                apiUrl: options.apiUrl,
            });
        }
        this.socketProvider = (_b = options.socketProvider) !== null && _b !== void 0 ? _b : new AutoUpgradingSocketProvider(options.rtcConfiguration, (_c = options.webrtc) !== null && _c !== void 0 ? _c : true);
    }
    join(hostId) {
        return this.socketProvider.createUhstSocket(this.relayClient, { type: "client", hostId }, this.debug);
    }
    host(hostId) {
        return new UhstHost(this.relayClient, this.socketProvider, hostId, this.debug);
    }
}
//# sourceMappingURL=UHST.js.map