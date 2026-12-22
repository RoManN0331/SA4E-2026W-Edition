# Components

This application uses three configurable components located in `plugins/` used to control the input/output technologies and LLM integrations.
Input and output channels are configured independently, which means that any input technology can be paired with any output technology.
Components are declared in the configuration file and selected by filename.

## Message format

All channels exchange UTF-8 encoded JSON objects with three mandatory fields:

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "language": "en",
  "text": "The early bird catches the worm."
}
```

| Field | Type | Properties |
|---|---|---|
| `id` | `string` | Non-empty identifier, preserved and forwarded, unchanged across stages |
| `language` | `string` | Non-empty BCP 47 tag, canonicalized via `Intl.getCanonicalLocales` |
| `text` | `string` | Non-empty natural-language text |

Additional JSON properties on incoming messages are ignored and omitted from the parsed message.


## Input channels

Implements the concrete logic for handling *incoming* messages based on a specific communication method.

### FileInputChannel

File based communication. Watches a directory for incoming JSON files, reading one message per file.

| Parameter | Type | Default | Description |
|---|---|---|---|
| `directory` | `string` | `./data/input` | Directory polled for incoming `*.json` files |


**Behavior**:
- Only top-level `*.json` files are read, polled every second (`1000 ms`) and processed sequentially.
- On startup `done/` and `failed` subdirs are created inside `directory`.
- After processing, each file is moved to `done/<filename>` on success or `failed/<filename>` on error.

**Configuration**:
```yaml
input:
  component: FileInputChannel
  parameters:
    directory: ./data/input
```

### HTTPInputChannel
Runs an HTTP server ([Hono](https://hono.dev/) on `Bun.serve`) accepting incoming JSON messages 
over a HTTP `POST` endpoint and exposes generated OpenAPI documentation.

| Parameter | Type | Default | Description |
|---|---|---|---|
| `port` | `number` | `3000` | Port the HTTP server listens on |
| `path` | `string` | `/messages` | Endpoint path accepting `POST` requests |

**Behavior**:
- `POST <path>` with `Content-Type: application/json` and a UTF-8 JSON message body.
- Returns `202 Accepted` once queued, or `400 Bad Request` if the body fails schema validation.
- `202` is returned immediately. The caller is not informed about failed attempts.
- `GET /docs` serves interactive Swagger UI. `GET /openapi.json` serves the OpenAPI 3.0.0 specification.

**Example**:
```bash
curl -X POST http://localhost:3000/messages \
  -H "Content-Type: application/json" \
  -d '{"id":"550e8400-e29b-41d4-a716-446655440000","language":"en","text":"The early bird catches the worm."}'
```

**Configuration**:
```yaml
input:
  component: HTTPInputChannel
  parameters:
    port: 3000
    path: /messages
```

## Output channels

Implements the concrete logic for handling *outgoing* messages based on a specific communication method.

### FileOutputChannel

Writes translated message as formatted UTF-8 JSON files.

| Parameter | Type | Default | Description |
|---|---|---|---|
| `directory` | `string` | `./data/output` | Target directory (created on startup) |

**Behavior**:
- Each message is written to `<directory>/<id>.json`
- Writing a second message with the same id overwrites existing files.

**Configuration**:
```yaml
output:
  component: FileOutputChannel
  parameters:
    directory: ./data/output
```


### HTTPOutputChannel

Forwards translated messages to a downstream HTTP endpoint using fetch.

| Parameter | Type | Default | Description |
|---|---|---|---|
| `url` | `string` | `http://localhost:3001/messages` | Destination endpoint (URL) |
| `method` | `string` | `POST` | HTTP method used for delivery |
| `timeoutMs` | `number` | `10000` | Request timeout in milliseconds |

**Behavior**:
- Sends the message as a UTF-8 JSON body with `Content-Type: application/json`.
- Any `2xx` status code is treated as delivered. Failed attempts are not retried.

**Configuration**:
```yaml
output:
  component: HTTPOutputChannel
  parameters:
    url: http://translator-2:3000/messages
    method: POST
    timeoutMs: 10000
```

## LLM proxies

LLM proxies implement the generic `execute(prompt: string): Promise<string | null>` interface.
The contract is intended to pass a prompt (`string`) to an llm and wait for a reply (`string`) or `null` 
without translation- and execution specific logic. Prompt construction and response cleanup are implemented
in `src/core/prompt.ts`.

### LLMProxy

Sends prompts to any self-hosted OpenAI-compatible `POST /chat/completions` endpoint 
via HTTP.


| Parameter | Type | Default | Description |
|---|---|---|---|
| `baseUrl` | `string` | `http://localhost:11434/v1` | Base URL of the OpenAI-compatible API |
| `model` | `string` | `qwen2.5:3b` | Model identifier (configs in this repo use `gemma3:4b` by default) |
| `temperature` | `number` | `0` | Sampling temperature |
| `timeoutMs` | `number` | `60000` | Request timeout in milliseconds |

**Configuration**:
```yaml
llm:
  component: LLMProxy
  parameters:
    baseUrl: http://localhost:11434/v1
    model: gemma3:4b
    temperature: 0
    timeoutMs: 60000
```
> Note: When running inside Docker with Ollama running on the host, set `baseUrl` to 
`http://host.docker.internal:11434/v1` (see [config/docker.yaml](../config/docker.yaml)).
No API keys or credentials are required for local Ollama models.

### MockLLMProxy

Deterministic external proxy (`external-plugins/MockLLMProxy.ts`) for testing pipelines and channels without calling a real LLM.
Extracts the content `{text}` inside the prompts `<text>...</text>` tags and returns `prefix {text}`.

| Parameter | Type | Default | Description |
|---|---|---|---|
| `prefix` | `string` | `[mock]` | Static prefix inserted in front of the text |

**Configuration**:

```yaml
# Plugin needs to imported via external plugins
pluginDir: ./external-plugins

llm:
  component: MockLLMProxy
  parameters:
    prefix: "[mock]"
```

> Note: `MockLLMProxy` is not built into the Docker image. See  [Extending](extending.md) for more information.


---

| | |
|:---|---:|
| <-- [Architecture](architecture.md) | [Extending](extending.md) --> |
