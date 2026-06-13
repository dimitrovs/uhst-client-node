import { RelaySocket } from "./RelaySocket";
export class RelaySocketProvider {
    createUhstSocket(relayClient, params, debug) {
        return new RelaySocket(relayClient, params, debug);
    }
}
//# sourceMappingURL=RelaySocketProvider.js.map