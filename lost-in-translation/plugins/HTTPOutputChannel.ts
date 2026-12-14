import type { OutputChannel, PluginFactory } from "@/core/types";

export default ((params) => {
    const url = String(params.url ?? "http://localhost:3001/messages");
    const method = String(params.method ?? "POST");
    const timeoutMs = Number(params.timeoutMs ?? 10000);
    
    return {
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
    }
}) satisfies PluginFactory<OutputChannel>;
