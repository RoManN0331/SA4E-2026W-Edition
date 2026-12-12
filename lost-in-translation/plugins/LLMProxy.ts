import type { LLMProxy } from "@/core/types";

let baseUrl = "http://localhost:11434/v1";
let model = "qwen2.5:3b";
let temperature = 0;
let timeoutMs = 60000;

export default {
    async init(params: Record<string, unknown>) {
        baseUrl = String(params.baseUrl ?? baseUrl);
        model = String(params.model ?? model);
        temperature = Number(params.temperature ?? temperature);
        timeoutMs = Number(params.timeoutMs ?? timeoutMs);
    },
    async execute(prompt: string) {
        const res = await fetch(`${baseUrl}/chat/completions`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ model, temperature, messages: [{ role: "user", content: prompt }] }),
            signal: AbortSignal.timeout(timeoutMs),
        });
        const body = await res.json().catch(() => null) as any;
        if (!res.ok) throw new Error(`LLM request failed (${res.status}): ${body?.error?.message ?? res.statusText}`);
        return body.choices?.[0]?.message?.content ?? null;
    },
} satisfies LLMProxy;