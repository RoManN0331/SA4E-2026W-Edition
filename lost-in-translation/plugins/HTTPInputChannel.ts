import type { IncomingMessage, InputChannel } from "@/core/types";
import { swaggerUI } from "@hono/swagger-ui";
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { EventEmitter, on } from "node:events";

let port = 3000;
let path = "/messages";

let server: ReturnType<typeof Bun.serve> | undefined;
const events = new EventEmitter();
const incoming = on(events, "message");

const MessageSchema = z.object({
    id: z.string().openapi({ example: "550e8400-e29b-41d4-a716-446655440000" }),
    language: z.string().openapi({ example: "en" }),
    text: z.string().openapi({ example: "The early bird catches the worm." }),
}).openapi("Message");


export default {
    async init(params: Record<string, unknown>) {
        port = Number(params.port ?? port);
        path = String(params.path ?? path);
    },
    async open() {
        const app = new OpenAPIHono();

        const postMessage = createRoute({
            method: "post",
            path,
            request: { body: { content: { "application/json": { schema: MessageSchema } } } },
            responses: {
                202: { description: "Message accepted" },
                400: { description: "Invalid message" },
            },
        });

        app.openapi(postMessage, (c) => {
            const msg = { payload: c.req.valid("json") };
            events.emit("message", msg);
            return c.body(null, 202);
        });

        app.doc("/openapi.json", { openapi: "3.0.0", info: { title: "Lost in Translation", version: "1.0.0" } });
        app.get("/docs", swaggerUI({ url: "/openapi.json" }));

        server = Bun.serve({ port, fetch: app.fetch });
        console.log(`HTTPInputChannel now listening on port ${server.url}`);
    },
    async receive() {
        const next = await incoming.next();
        return next.done ? null : next.value[0];
    },
    async close() {
        await incoming.return?.();
        server?.stop();
    },
} satisfies InputChannel;
