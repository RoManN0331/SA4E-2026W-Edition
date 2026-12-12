import { parseMessage } from "./message";
import { buildPrompt, cleanResponse } from "./prompt";
import type { InputChannel, LLMProxy, Message, OutputChannel, ServiceSettings } from "./types";

export class TranslationService {

    private running = false;
    private closed = false;
    private loop?: Promise<void>;

    constructor(
        private readonly input: InputChannel,
        private readonly output: OutputChannel,
        private readonly llm: LLMProxy,
        private readonly settings: ServiceSettings
    ) {}

    async start() {
        await this.llm.open?.();
        await this.output.open?.();
        await this.input.open?.(); 

        this.running = true;
        this.loop = this.run().catch(err => console.error("Service loop crashed:", err));
        
    }

    private async run() {
        while (this.running) {
            let req = null;
            try {
                req = await this.input.receive();
                if (req === null) break;

                await this.handle(req.payload);
                await req.onSuccess?.();
            } catch (err) {
                const error = err instanceof Error 
                    ? err
                    : new Error(String(err))
                console.error(`[${this.settings.name ?? "translator"}] Failed to handle message:`, error.message);
                await req?.onError?.(error);
            }
        }
    }

    private async handle(payload: unknown): Promise<Message> {
        const msg = parseMessage(payload);
        
        const prompt = buildPrompt(msg, this.settings);
        const raw = await this.llm.execute(prompt);
    
        if (raw === null) {
            throw new Error(`LLM returned no response for message ${msg.id}`);
        }

        const translated = cleanResponse(raw);
        if (!translated) {
            throw new Error(`LLM returned no response for message ${msg.id}`);
        }
        console.log("Prompt:", prompt);
        console.log("Raw:", raw);
        console.log("translated:", translated);

        const outgoing: Message = {
            id: msg.id,
            language: this.settings.targetLanguage,
            text: translated
        };

        await this.output.send(outgoing);
        return outgoing;
    }

    async stop(): Promise<void> {
        this.running = false;
        if (this.closed) return;
        this.closed = true;

        await Promise.allSettled([
            this.input.close?.(),
            this.output.close?.(),
            this.llm.close?.()
        ]);
        await this.loop;
    }
}