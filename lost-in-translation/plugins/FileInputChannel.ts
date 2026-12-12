import type { InputChannel } from "@/core/types";
import { mkdir, readdir, rename } from "node:fs/promises";
import { join } from "node:path";


let directory = "./data/input";
let closed = false;

const mv = (file: string, dest: "done" | "failed") => rename(join(directory, file), join(directory, dest, file))

export default {
    async init(params: Record<string, unknown>) {
        directory = String(params.directory ?? directory);
    },
    async open() {
        await mkdir(join(directory, "done"), { recursive: true});
        await mkdir(join(directory, "failed"), { recursive: true});
    },
    async receive() {
        while (!closed) {
            const file = (await readdir(directory)).filter(f => f.endsWith(".json"))[0];
            if (file) {
                return {
                    payload: await Bun.file(join(directory, file)).text(),
                    onSuccess: () => mv(file, "done"),
                    async onError(error) {
                        console.log(`Could not process message ${file}`);
                        mv(file, "failed");
                    },
                }
            }
            await Bun.sleep(1000);
        }
        return null;
    },
    async close() { closed = true; },
} satisfies InputChannel