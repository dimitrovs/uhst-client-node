import { UhstRelayClient } from './contracts/UhstRelayClient';
import { SocketEventSet, UhstSocket } from './contracts/UhstSocket';
import { ClientSocketParams, HostSocketParams, Message, RelayEvent, SocketTransport } from './models';
/**
 * A [[UhstSocket]] that always establishes a relay connection first and then,
 * transparently and automatically, tries to upgrade it to a direct WebRTC data
 * channel:
 *
 * - The **host** always attempts to upgrade every client that connects: as soon
 *   as a client announces itself it sends a WebRTC offer.
 * - The **client** answers any offer it receives and, once the data channel is
 *   open, application messages flow peer-to-peer.
 * - If WebRTC cannot be established (or later drops) the socket keeps/falls back
 *   to the relay, so messaging never breaks. Different clients of the same host
 *   can independently end up on WebRTC or the relay.
 *
 * The active transport is exposed via [[transport]] and the `transportchange`
 * event so the application can tell whether it is connected peer-to-peer or
 * through the relay.
 */
export declare class AutoUpgradingSocket implements UhstSocket {
    private relayClient;
    private rtcConfiguration;
    private debug;
    private _ee;
    private _remoteId;
    private _transport;
    private token;
    private sendUrl?;
    private relayMessageStream?;
    private webrtcEnabled;
    private connection?;
    private dataChannel?;
    private remoteDescriptionSet;
    private pendingCandidates;
    constructor(relayClient: UhstRelayClient, rtcConfiguration: RTCConfiguration, params: HostSocketParams | ClientSocketParams, webrtcEnabled: boolean, debug: boolean);
    get remoteId(): string;
    get transport(): SocketTransport;
    on<EventName extends keyof SocketEventSet>(eventName: EventName, handler: SocketEventSet[EventName]): void;
    once<EventName extends keyof SocketEventSet>(eventName: EventName, handler: SocketEventSet[EventName]): void;
    off<EventName extends keyof SocketEventSet>(eventName: EventName, handler: SocketEventSet[EventName]): void;
    send(message: string): Promise<any>;
    send(message: Blob): Promise<any>;
    send(message: ArrayBuffer): Promise<any>;
    send(message: ArrayBufferView): Promise<any>;
    close(): void;
    handleMessage: (message: Message) => void;
    handleRelayEvent: (event: RelayEvent) => void;
    handleRelayError: () => void;
    private sendOverRelay;
    private initClient;
    private createConnection;
    /** Host side: proactively offer a WebRTC upgrade to the client. */
    private startHostUpgrade;
    /** Client side: answer an offer received from the host. */
    private handleOffer;
    /** Host side: apply the client's answer. */
    private handleAnswer;
    private handleRemoteIceCandidate;
    private flushPendingCandidates;
    private configureDataChannel;
    private upgrade;
    private downgrade;
}
