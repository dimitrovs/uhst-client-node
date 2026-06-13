import { NetworkError, NetworkUnreachable } from './UhstErrors';
const REQUEST_OPTIONS = {
    method: 'POST',
};
const getRequestOptions = (body) => {
    if (body) {
        return Object.assign(Object.assign({}, REQUEST_OPTIONS), { headers: {
                'Content-Type': 'application/json',
            }, body: JSON.stringify(body) });
    }
    else {
        return REQUEST_OPTIONS;
    }
};
export class NetworkClient {
    async post(url, queryParams, body, timeout) {
        if (queryParams && queryParams.length > 0) {
            url = `${url}?${queryParams.join('&')}`;
        }
        let response;
        try {
            response = timeout
                ? await this.fetchWithTimeout(url, Object.assign(Object.assign({}, getRequestOptions(body)), { timeout }))
                : await fetch(url, getRequestOptions(body));
        }
        catch (error) {
            throw new NetworkUnreachable(error);
        }
        if (response.status == 200) {
            return response.json();
        }
        else {
            throw new NetworkError(response.status, `${response.statusText}`);
        }
    }
    async get(url, queryParams, timeout, headers) {
        if (queryParams && queryParams.length > 0) {
            url = `${url}?${queryParams.join('&')}`;
        }
        let response;
        try {
            if (timeout) {
                response = await this.fetchWithTimeout(url, Object.assign({ timeout }, (headers ? { headers } : {})));
            }
            else if (headers) {
                response = await fetch(url, { headers });
            }
            else {
                response = await fetch(url);
            }
        }
        catch (error) {
            throw new NetworkUnreachable(error);
        }
        if (response.status == 200) {
            return response.json();
        }
        else {
            throw new NetworkError(response.status, `${response.statusText}`);
        }
    }
    async fetchWithTimeout(resource, options) {
        const { timeout = 8000 } = options;
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), timeout);
        const response = await fetch(resource, Object.assign(Object.assign({}, options), { signal: controller.signal }));
        clearTimeout(id);
        return response;
    }
}
//# sourceMappingURL=NetworkClient.js.map