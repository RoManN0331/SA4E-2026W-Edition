import type { LLMProxy, PluginFactory } from "@/core/types";

export default ((params) => {
    const baseUrl = String(params.baseUrl ?? "http://localhost:11434/v1");
    const model = String(params.model ?? "qwen2.5:3b");
    const temperature = Number(params.temperature ?? 0);
    const timeoutMs = Number(params.timeoutMs ?? 60000);
    
    return {
        async execute(prompt: string) {
            const res = await fetch(`${baseUrl}/chat/completions`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ model, temperature, messages: [{ role: "user", content: prompt }] }),
                signal: AbortSignal.timeout(timeoutMs),
            });
            const body = await res.json().catch(() => null) as any;
            if (!res.ok) throw new Error(`LLM request failed (${res.status}): ${body?.error?.message ?? res.statusText}`);
            return body?.choices?.[0]?.message?.content ?? null;
        },
    }
}) satisfies PluginFactory<LLMProxy>;