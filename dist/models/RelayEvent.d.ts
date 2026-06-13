import { Message } from './Message';
export declare enum RelayEventType {
    CLIENT_CLOSED = "client_closed",
    HOST_CLOSED = "host_closed"
}
export interface RelayEvent extends Message {
    eventType: RelayEventType;
}
export declare function isRelayEvent(obj: any): obj is RelayEvent;
