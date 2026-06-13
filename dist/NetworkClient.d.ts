export declare class NetworkClient {
    post(url: string, queryParams?: string[], body?: any, timeout?: number): Promise<any>;
    get(url: string, queryParams?: string[], timeout?: number, headers?: Record<string, string>): Promise<any>;
    fetchWithTimeout(resource: any, options: any): Promise<any>;
}
