# Lost in Translation

Implementation of an extensible translation and message transportation service for Exercise 1 of *Software Architectures for Enterprises* (WS 2026/27).
This project applies key software architecture concepts like Inversion of Control (IoC), Dependency Injection (DI), and dynamic component loading. The service receives JSON messages, translates their content into a configured target language using an LLM, and forwards the result, like one player in a game of *Stille Post*. Sending, receiving and interacting with LLMs are designed to be replaceable and independent of the core architecture using external configurations and a clearly defined plugin API.

## Prerequisites

To run the service locally, install [Bun](https://bun.com) and [Ollama](https://ollama.com/). Alternatively install [Docker](https://www.docker.com/) (with Compose v2). Pull a suitable model from Ollama. The setup below assumes using the default model `gemma3:4b`:

```bash
ollama pull gemma3:4b
ollama serve
```

> No API keys or credentials are required for local Ollama. Any OpenAI-compatible `/v1/chat/completions` endpoint can be configured to work with the built-in LLM proxy.

## Getting started

Ensure that the Ollama server is running for any of the methods below.
From the `lost-in-translation` directory:

### Local
```bash
bun install
CONFIG_FROM=config/example.yaml bun start
```
Alternatively create a `.env` file in the working directory and set `CONFIG_FROM` accordingly.

Drop a message into `data/input` to trigger a translation process:
```bash
cat << 'EOF' > data/input/sample.json 
{
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "language": "en",
    "text": "The early bird catches the worm."
}
EOF
```
The translation service writes the translated message to `data/output/`.

### Docker

Before building and running the container, make sure to create any directory that's going to be mounted to avoid permission mismatches.
```bash
mkdir -p data/input data/output data/logs dist/plugins
```


Build and run a single containerized image:

```bash
docker compose up --build
```

> Note that running the service via Docker defaults to using the [docker.yaml](config/docker.yaml) configuration instead. Configs, data and plugins are passed through via mounts. They can be modified in [docker-compose.yaml](docker-compose.yaml):

```yaml
services:
  translator:
    volumes:
      - ./config:/app/config:ro
      - ./dist/plugins:/app/external-plugins
      - ./data:/app/data
```

When switching configurations or adding plugins make sure to restart the container:
```bash
CONFIG_FROM=/app/config/mock.yaml docker compose up --force-recreate
```

### Pipeline

The 3-stage round-trip pipeline (see [Exercise 1 - Task 7](../exercises/exercise-1/SA4E-Exercise-1-Lost-in-Translation.pdf)) can be run using Docker Compose as well:

```bash
docker compose -f docker-compose.pipeline.yaml up --build
```
Messages can be dropped into `data/input` as shown above. In this example, the message is passed through three translation instances (`data/input/` --> `stage-1 (ru)` --> `stage-2 (ja)` --> `stage-3 (en)` --> `data/output/`).
See [Validation](docs/validation.md) for pipeline details and the automated experiment runner.


## Configuration

Every service instance is configured through an individual YAML file passed via the `CONFIG_FROM` environment variable and validated at startup. A minimal configuration selects the target language and specifies one component for the input channel, output channel and LLM proxy:

```yaml
service:
  name: example
  targetLanguage: ru

input:
  component: FileInputChannel
  parameters:
    directory: ./data/input

output:
  component: FileOutputChannel
  parameters:
    directory: ./data/output

llm:
  component: LLMProxy
  parameters:
    baseUrl: http://localhost:11434/v1
    model: gemma3:4b
```

This project contains several presets:

| Config file | Description |
|---|---|
|  [example.yaml](config/example.yaml)          | Complete configuration reference |
|  [docker.yaml](config/docker.yaml)            | Docker instance with Ollama running on the host |
|  [mock.yaml](config/mock.yaml)                | Single instance using external `MockLLMProxy` plugin |
|  [pipeline (stage1 - 3)](config/pipeline/)    | 3-stage distributed pipeline |


See [example.yaml](config/example.yaml) for all options for a full overview of configuration and built-in plugins options.

## Project structure

```text
lost-in-translation/
├── src/
│   ├── core/              # Translation service, message/prompt logic, plugin interfaces
│   ├── composition/       # Config loader, dynamic plugin loader, pino logger
│   └── index.ts           # Entry point
├── plugins/               # Built-in channels (File, HTTP) and OpenAI-compatible LLMProxy
├── external-plugins/      # External plugin sources (MockLLMProxy), built separately
├── config/                # Example configurations
├── experiments/           # Task 8 experiments
├── docs/                  # Documentation
├── Dockerfile
├── docker-compose.yaml
└── docker-compose.pipeline.yaml
```

## Documentation

| Guide | Scope |
|---|---|
| [Architecture](docs/architecture.md)  | Internal design, dynamic plugin loading, DI, error handling, logging |
| [Components](docs/components.md)      | Message format, File & HTTP channels, LLM proxies |
| [Extending](docs/extending.md)        | Plugin factory API, building external plugins, example using `MockLLMProxy` |
| [Validation](docs/validation.md)      | Distributed 3-stage pipeline and translation experiment overview |
| [Experiments](experiments/README.md)  | Task 8: complete results |



## Deliverables

This section covers the deliverables for submitting this project as part of Exercise 1 of SA4E and provides an overview of where to find the respective submission requirements.

| Deliverable | Files / Directories |
|---|---|
| Translation service               | `src/core`, `index.ts` |
| Composition mechanism             | `src/composition` |
| Input & Output channel plugins    | `plugins/FileInputChannel.ts`, `FileOutputChannel.ts`, `HTTPInputChannel.ts`, `HTTPOutputChannel.ts` |
| Functional LLM & Mock proxy       | `plugins/LLMProxy.ts`, `external-plugins/MockLLMProxy.ts` |
| Build & execution steps           | `README.md`, `Dockerfile`, `docker-compose.yaml` |
| Example configurations            | `config/` |
| Validation pipeline               | `config/pipeline/`, `docker-compose.pipeline.yaml` |
| Documentation                     |  `docs/` |
| Experiment                        | `experiments/` |
