# Architecture

## Overview

The translation service separates its core translation logic from all transport and LLM provider details. The core (`src/core`) only depends on three interfaces: `InputChannel`, `OutputChannel`, `LLMProxy`. Concrete implementations are integrated as independent plugins. This project ships with a few built-in plugins located in `plugins/`, namely: HTTP- and filebased input/output channels and an OpenAI compatible proxy. External plugins that implement the plugin specific contract can be included through a configuratble external directory.
At startup, the composition layer (`src/composition` and `src/index.ts`) reads the YAML configuration, dynamically loads the requested plugins, validates their interface at runtime and injects the created instances into `TranslationService`.


![Lost-In-Translation architecture diagramm](./assets/lit-architecture.svg)

Since `src/core/` never imports HTTP, filesystem, or provider-specific code, the communcation channels and LLM backends can be swapped or extended with nothing more than changes in configuration files.

## Tech stack

| Task | Choice | Role |
|---|---|---|
| Runtime, Language | [Bun](https://bun.com/), [TypeScript](https://www.typescriptlang.org/) | Native TypeScript execution, easy runtime `import()` for plugins, built-in YAML parser and plugin bundler |
| Config validation | [Zod](https://zod.dev/) | Validate configuration against a defined schema at startup |
| HTTP & API docs | [Hono](https://hono.dev/), `@hono/zod-openapi`, `@hono/swagger-ui` | Used inside `HTTPInputChannel` for routing, schema validation, and `/docs` Swagger UI |
| Logging | [pino](https://getpino.io/) | Structured JSON logging to `stdout` and optional per-instance log files |
| Packaging | [Docker](https://www.docker.com) (Compose) | Reproducible single-instance and 3-stage pipeline deployments |
| LLM runtime | [Ollama](https://ollama.com/) | Local OpenAI-compatible inference server (default model `gemma3:4b`) |


## Components

| Module | Path | Responsibility |
| --- | --- | --- |
| Entry point | `src/index.ts` | Loads config, configures logging, scans plugins and injects them, handles `SIGINT`/`SIGTERM` |
| Translation service | `src/core/translation-service.ts` | Runs the message loop, parsing, prompting, LLM execution, response cleaning, and forwarding |
| Message & prompt logic | `src/core/message.ts`, `src/core/prompt.ts` | Validates payloads, BCP 47 tags, builds and cleans prompts |
| Plugin contracts | `src/core/types.ts` | Defines `Message`, `Lifecycle`, `IncomingMessage`, `InputChannel`, `OutputChannel`, `LLMProxy`, and `PluginFactory` |
| Config loader | `src/composition/config.ts` | Parses the YAML config given at `CONFIG_FROM` and validates it with Zod |
| Plugin loader | `src/composition/loader.ts` | Scans plugin directories, dynamically imports factories, instantiates and type-checks configured components |
| Logger | `src/composition/logger.ts` | Configures the shared pino logger |

Plugins only import types from `src/core/types.ts` . There are never any references between the core and plugin.

## Processing flow


On startup, the application validates its config, loads and injects the configured plugins, and calls `TranslationService.start()`. It opens its injected components in the order `llm.open()`, `output.open()`, `input.open()`, ensuring downstream resources are ready before any messages arrive. Following startup, it runs a sequential loop:

```text
input.receive() --> parseMessage() --> buildPrompt() --> llm.execute() --> cleanResponse() --> output.send()
```

1. `InputChannel.receive()` waits for the incoming messages and returns an `IncomingMessage` containing the raw `payload` along with optional `onSuccess()` and `onError()` callbacks (or `null` when the channel closes).
2. `parseMessage()` validates the JSON structure, checks for non-empty `id`, `language`, and `text` fields, and canonicalizes the BCP 47 language tag.
3. `buildPrompt()` resolves source and target tags into readable names via `Intl.DisplayNames` and fills `{source}`, `{target}`, and `{text}` parameters into the configured prompt template (or default template).
4. `llm.execute()` submits the prompt to the configured LLM proxy, `cleanResponse()` strips any surrounding `<text>` tags and whitespaces. Empty or `null` replies are treated as errors.
5. A new `Message` is created keeping the original `id`, setting `language` to `service.targetLanguage`, and attaching the translated text, then handed to `output.send()`.

If every step succeeds, `onSuccess()` is called. If any step throws, the message is not forwarded, the error is logged, and `onError()` lets the input channel handle the failure (for example, `FileInputChannel` moves the file to `failed/`). On `SIGINT` or `SIGTERM`, `stop()` closes all three components.
...

## Component composition

Dynamic component loading and dependency injection are implemented in `src/composition/loader.ts` and `src/index.ts` without using an IoC or DI framework.

Each plugin default-exports a factory function `(params: Record<string, unknown>) => T` matching `PluginFactory<T>`. At startup, `loadFromConfig()`scans the built-in `plugins/` directory and, if configured, an external `pluginDir`.
This application supports dynamic imports of individual `.ts`/`.js` files or subdirectories containing the plugin code.
The configured `input`, `output` and `llm` components are resolved by their file (or directory) name, instantiated with their `parameters` and validated at runtime to ensure they expose the required functions.

`src/index.ts` injects the three instances into `TranslationService` via its constructor:

```ts
const { input, output, llm } = await loadFromConfig(config);
const translate = new TranslationService(input, output, llm, config.service);
```

See [Extending](extending.md) for how to implement, bundle and mount additional plugins.


## Configuration

Every service instance read a YAML config file from the path given by the env variable `CONFIG_FROM` (`src/composition/config.ts`). Invalid syntax or missing fields throw an error and exit the application. The following config variables are supported:

| Key | Required | Default | Description |
|--- |---|---|---|
| `service.name` | No | `translator` | Instance identifier |
| `service.targetLanguage` | Yes | — | Target BCP 47 language tag for outgoing messages |
| `service.promptTemplate` | No | Built-in template | Custom prompt. Must include `{source}`, `{target}`, and `{text}` |
| `pluginDir` | No | — | Compiled external plugins, read after `plugins/` |
| `input`, `output`, `llm` | Yes | — | Each specifies `component` (plugin name) and optional `parameters` map |
| `logging.level` | No | `info` | Log verbosity: `info`, `debug`, or `error` |
| `logging.outDir` | No | — | Write logs to file: `<timestamp>_<service>.log` |

See [config/example.yaml](../config/example.yaml) for a fully commented reference and [Components](components.md) for each built in plugin's parameters.


## Error handling

This application is designed to handle errors gracefully and only exit (exit code `1`) under certain circumstances. Runtime errors during message handling are isolated to the current massage and don't forward a failed or empty translation.

| Condition | Behavior | Exit? (Code) | 
|---|---|---|
| Missing `CONFIG_FROM`, invalid YAML, schema error                  | Logged as `startup failed` |  Yes: `1` |
| Missing `pluginDir`, unknown component, wrong interface            | Logged as `startup failed` | Yes: `1` |
| Broken plugin file in scanned directory                            | Logged and skipped. Fail only if that component is loaded | No / Yes: `1` | 
| Invalid JSON, missing/empty fields, bad BCP 47 tag                 | Logged, `onError` callback executed, msg not forwarded | No |
| LLM unreachable, non-2xx response, timeout, or empty reply         | Logged, `onError` callback executed, msg not forwarded | No |
| Output channel delivery failure (HTTP non-2xx, timeout, I/O error) | Logged, `onError` callback executed | No | 


## Logging

This application uses [pino](https://getpino.io/) (`src/composition/logger.ts`) to produce JSON logs with ISO-8601 timestamps and the configured `service` name bound to every entry. Each processed message gets logged with its `id` and `language` code along the three lifecycle events `received`, `translated` and `sent`:  

```json
{"level":30,"time":"2026-12-18T17:00:00.000Z","service":"stage-1","id":"550e8400-e29b-41d4-a716-446655440000","from":"en","to":"ru","msg":"translated"}
```

By default log level `info` only logs the lifecycle events without the message content. Use log level `debug` to switch to more verbose logging. The logger can be configured to write to file by setting `logging.outDir` in the config (see [Configuration](#configuration)). 


---

| | |
|:---|---:|
| <-- [Overview](../README.md) | [Components](components.md) --> |