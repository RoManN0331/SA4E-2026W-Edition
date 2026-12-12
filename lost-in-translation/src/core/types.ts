// Config
export type ComponentSpec = {
    component: string;
    parameters: Record<string, unknown>;
};

export type AppConfig = {
    service: {
        name?: string;
        targetLanguage: string;
        promptTemplate?: string;
    };
    pluginDir: string
    input: ComponentSpec;
    output: ComponentSpec;
    llm: ComponentSpec;
};

export type ServiceSettings = AppConfig["service"];

// Core interfaces

export interface Message {
    id: string;
    language: string;
    text: string;
};

export interface Lifecycle {
    init(params: Record<string, unknown>): Promise<void>;
    open?(): Promise<void>;
    close?(): Promise<void>;
}

export interface IncomingMessage {
    payload: unknown;
    onSuccess?(): Promise<void>;
    onError?(error: Error): Promise<void>;
}

// Dynamic components

export interface InputChannel extends Lifecycle {
    receive(): Promise<IncomingMessage | null>;
}

export interface OutputChannel extends Lifecycle {
    send(message: Message): Promise<void>;
}

export interface LLMProxy extends Lifecycle {
    execute(prompt: string): Promise<string | null>;
}

export type Plugin = InputChannel | OutputChannel | LLMProxy;