// Config
export type ComponentSpec = {
    component: string;
    parameters: Record<string, unknown>;
};

export type AppConfig = {
    service: {
        name: string;
        targetLanguage: string;
        promptTemplate?: string;
    };
    pluginDir?: string
    input: ComponentSpec;
    output: ComponentSpec;
    llm: ComponentSpec;
    logging: {
        level: "info" | "debug" | "error";
        outDir?: string;
    };
};

export type ServiceSettings = AppConfig["service"];

// Message format

export interface Message {
    id: string;
    language: string;
    text: string;
};

// Component and Plugin abstractions

export interface Lifecycle {
    open?(): Promise<void>;
    close?(): Promise<void>;
}

export interface IncomingMessage {
    payload: unknown;
    onSuccess?(): Promise<void>;
    onError?(error: Error): Promise<void>;
}

export interface InputChannel extends Lifecycle {
    receive(): Promise<IncomingMessage | null>;
}

export interface OutputChannel extends Lifecycle {
    send(message: Message): Promise<void>;
}

export interface LLMProxy extends Lifecycle {
    execute(prompt: string): Promise<string | null>;
}

export type PluginFactory<T> = (params: Record<string, unknown>) => T;

export type Plugin = InputChannel | OutputChannel | LLMProxy;