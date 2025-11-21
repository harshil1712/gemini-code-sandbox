# Gemini Code Sandbox

A Cloudflare Workers application that integrates Google's Gemini AI with Cloudflare Sandbox to generate and run code in isolated containers. This project demonstrates "vibe coding" - using AI to generate and modify code based on natural language prompts, with live preview capabilities.

## Features

- **AI-Powered Code Generation**: Use Gemini CLI to generate code from natural language descriptions
- **Isolated Execution**: Run code safely in Cloudflare Sandbox containers
- **Live Preview**: Automatically serve modified applications with live URLs
- **React Development**: Clone and modify React projects on the fly
- **Streaming Logs**: Real-time feedback from code generation and execution

## Architecture

- **Framework**: [Hono](https://hono.dev/) - Fast, lightweight web framework
- **Sandbox**: [@cloudflare/sandbox](https://developers.cloudflare.com/sandbox/) - Isolated code execution environment
- **AI**: [Gemini CLI](https://github.com/google-gemini/gemini-cli) - Google's generative AI
- **Runtime**: Cloudflare Workers with Durable Objects

## Prerequisites

- Node.js 18+
- [Cloudflare account](https://dash.cloudflare.com/sign-up)
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/)
- Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

## Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/harshil1712/gemini-code-sandbox
   cd gemini-code-sandbox
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   wrangler secret put GEMINI_API_KEY
   # Paste your Gemini API key when prompted
   ```

4. **Run locally**
   ```bash
   npm run dev
   ```

## API Endpoints

### `GET /message`
Simple health check endpoint.

**Response:**
```json
"Hello Hono!"
```

### `POST /vibe/gemini`
Execute Gemini CLI commands in a sandbox.

**Request:**
```json
{
  "text": "Create a function to calculate fibonacci numbers"
}
```

**Response:**
```json
{
  "response": "... generated code ..."
}
```

### `POST /vibe/server`
Clone a React project, use Gemini to modify it, and serve it with a live preview URL.

**Workflow:**
1. Clones a Vite React template
2. Installs dependencies
3. Uses Gemini to modify the project based on hardcoded prompt
4. Starts development server
5. Exposes port and returns preview URL

**Response:**
```json
{
  "previewUrl": "https://...",
  "serverReady": true
}
```

## Development

### Type Generation
Generate/synchronize types based on your Worker configuration:
```bash
npm run cf-typegen
```

Pass the `CloudflareBindings` as generics when instantiating `Hono`:
```ts
// src/index.ts
const app = new Hono<{ Bindings: CloudflareBindings }>()
```

### Local Development
```bash
npm run dev
```

### Deploy to Production
```bash
npm run deploy
```

## Configuration

The project uses `wrangler.jsonc` for configuration:

- **Containers**: Uses custom Dockerfile with Gemini CLI pre-installed
- **Durable Objects**: Sandbox instances for isolated execution
- **Assets**: Static files served from `./public`
- **Observability**: Enabled for monitoring

## Container Image

The custom Dockerfile extends the Cloudflare Sandbox base image:
- Pre-installs Gemini CLI globally
- Exposes port 8080 for web applications

## How It Works

1. **Sandbox Creation**: Each request gets a sandbox instance (currently using "demo" name)
2. **Environment Setup**: Gemini API key is injected into the sandbox
3. **CLI Installation**: Gemini CLI is installed (or pre-installed via Dockerfile)
4. **Code Generation**: Gemini processes natural language prompts
5. **Execution**: Generated code runs in the isolated sandbox
6. **Preview**: For web apps, ports are exposed and preview URLs generated

## Limitations

- Currently uses a single sandbox name ("demo") instead of unique UUIDs per request
- Maximum 1 sandbox instance as configured in `wrangler.jsonc`
- "lite" instance type for resource-constrained environments

## Future Improvements

- [ ] Use `crypto.randomUUID()` for unique sandbox instances per request
- [ ] Add support for multiple programming languages
- [ ] Implement session management for multi-turn conversations
- [ ] Add streaming responses for real-time code generation feedback
- [ ] Support custom project templates beyond the hardcoded Vite React template

## Learn More

- [Cloudflare Workers Documentation](https://developers.cloudflare.com/workers/)
- [Cloudflare Sandbox API](https://developers.cloudflare.com/sandbox/)
- [Gemini API](https://ai.google.dev/)
- [Hono Framework](https://hono.dev/)

