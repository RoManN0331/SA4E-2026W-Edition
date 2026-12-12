import type { OutputChannel } from "@/core/types";

let url = "http://localhost:3001/messages";
let method = "POST";
let timeoutMs = 10000;

export default {
    async init(params: Record<string, unknown>) {
        url = String(params.url ?? url);
        method = String(params.method ?? method);
        timeoutMs = Number(params.timeoutMs ?? timeoutMs);
    },
    async send(msg) {
        const res = await fetch(url, {
            method: method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(msg),
            signal: AbortSignal.timeout(timeoutMs),
        });
        if (!res.ok) {
            const detail = await res.text().catch(() => "");
            throw new Error(`HTTPOutputChannel: delivery to ${url} failed (${res.status}) ${detail}`);
        }       
    },
} satisfies OutputChannel;
