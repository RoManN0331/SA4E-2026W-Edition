import type { OutputChannel } from "@/core/types";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

let directory = "./data/output";

export default {
    async init(params: Record<string, unknown>) {
        directory = String(params.directory ?? directory);
    },
    async open() {
        await mkdir(directory, { recursive: true });
    },
    async send(msg) {
        const file = join(directory, `${msg.id}.json`);
        await Bun.write(file, JSON.stringify(msg, null, 2))
    },
    async close() {},
} satisfies OutputChannel;