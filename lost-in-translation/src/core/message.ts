import type { Message } from "./types";

function parseString(obj: Record<string, unknown>, field: string): string {
    const value = obj[field];
    if (typeof value !== "string") {
        throw new Error(`Error while parsing string '${field}'. Object is not a string`);
    }
    if (value.trim().length === 0) {
        throw new Error(`Error while parsing string '${field}'. String cannot be empty`);
    }
    return value.trim();
}

function parseLanguageCode(lang: string) {
    const [cannonical] = Intl.getCanonicalLocales(lang);
    if (!cannonical) {
        throw new Error(`Invalid BCP 47 language tag: "${lang}"`);
    }
    return cannonical;
}

export function parseMessage(raw: unknown): Message {
    let data: unknown = raw;

    if (typeof raw === "string") {
        try {
            data = JSON.parse(raw);
        } catch (err) {
            throw new Error(`Invalid JSON message: ${err}`);
        }
    }
    if (data === null || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("Invalid message: Expected JSON object");
    }

    const json = data as Record<string, unknown>;

    return {
        id: parseString(json, "id"),
        language: parseLanguageCode(parseString(json, "language")),
        text: parseString(json, "text"),
    } as Message;
}