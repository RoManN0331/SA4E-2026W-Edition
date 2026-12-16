import pino from "pino";

export const streams = pino.multistream([{ level: "debug", stream: process.stdout }]);

export const logger = pino({
    level: "info",
    timestamp: pino.stdTimeFunctions.isoTime,
    serializers: {
        text: (text) => (logger.isLevelEnabled("debug") ? text : undefined),
    },
}, streams);