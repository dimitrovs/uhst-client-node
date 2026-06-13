var PayloadType;
(function (PayloadType) {
    PayloadType["STRING"] = "string";
    PayloadType["BLOB"] = "blob";
})(PayloadType || (PayloadType = {}));
export class RelayMessage {
    async setPayload(message) {
        switch (typeof message) {
            case "string":
                this.payload = message;
                this.payloadType = PayloadType.STRING;
                break;
            case "object":
                if (message instanceof Blob) {
                    this.payloadType = PayloadType.BLOB;
                    this.payload = await this.blobToBase64(message);
                }
                else {
                    throw Error("Unsupported message type.");
                }
                break;
            default:
                throw Error("Unsupported message type.");
        }
    }
    async getPayload() {
        switch (this.payloadType) {
            case PayloadType.STRING:
                return this.payload;
            case PayloadType.BLOB: {
                console.log(this.payload);
                const result = await fetch(this.payload).then(res => res.blob());
                return result;
            }
        }
    }
    blobToBase64(blob) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.readAsDataURL(blob);
            reader.onloadend = function () {
                resolve(reader.result);
            };
        });
    }
}
//# sourceMappingURL=RelayMessage.js.map