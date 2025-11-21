import { Hono } from "hono";
import {
  getSandbox,
  LogEvent,
  parseSSEStream,
  proxyToSandbox,
} from "@cloudflare/sandbox";

export { Sandbox } from "@cloudflare/sandbox";

const app = new Hono<{ Bindings: CloudflareBindings }>();

app.get("/message", (c) => {
  return c.text("Hello Hono!");
});

app.post("/vibe/gemini", async (c) => {
  // Get user message
  const { text }: { text: string } = await c.req.json();

  // const sandboxName = crypto.randomUUID();
  // use sandboxName to create unique sanbox for each request
  const sandbox = getSandbox(c.env.Sandbox, "demo");

  // set Gemini API Key
  await sandbox.setEnvVars({
    GEMINI_API_KEY: c.env.GEMINI_API_KEY,
  });

  // Install Gemini CLI
  console.log("Installing Gemini CLI...");
  await sandbox.exec("npm install -g @google/gemini-cli@latest");

  // Pass user message
  console.log("Asking Gemini to generate code...");
  const ai = await sandbox.exec(`gemini --yolo "${text}"`);

  return c.json({
    response: ai.stdout,
  });
});

app.post("/vibe/server", async (c) => {
  const url = new URL(c.req.url);
  const hostname = url.host;

  // const sandboxName = crypto.randomUUID();
  // use sandboxName to create unique sanbox for each request
  const sandbox = getSandbox(c.env.Sandbox, "demo");

  // Clone Git Repo
  if (!(await sandbox.exists("/workspace/vite-react")).exists) {
    console.log("Cloning repository...");
    await sandbox.gitCheckout("https://github.com/harshil1712/vite-react.git", {
      targetDir: "vite-react",
    });
  } else {
    console.log("Repository already exists, skipping clone");
  }

  // set Gemini API Key
  await sandbox.setEnvVars({
    GEMINI_API_KEY: c.env.GEMINI_API_KEY,
  });

  // Install Gemini CLI
  // await sandbox.exec("npm install -g @google/gemini-cli@latest");

  // cd into the repo and install dependencies
  await sandbox.exec("cd vite-react && npm install");

  // Use Gemini to generate server code (but not run it)
  // console.log("Asking Gemini to generate server code...");
  const codeGen = await sandbox.execStream(
    `gemini --yolo "Using the existing React project, change the background color to give it Berlin's vibe. We should also update the message to show something in German. We are using TailwindCSS 4, it is already configured. Do not start the dev server."`
  );
  // const codeGen = await sandbox.execStream(
  //   `gemini --yolo "Using the existing React project, help me create a simple portfolio website. We are using TailwindCSS 4, it is already configured. Do not start the dev server."`
  // );

  for await (const event of parseSSEStream(codeGen)) {
    switch (event.type) {
      case "stdout":
        console.log("Gemini Output:", event.data);
        break;
      case "complete":
        console.log("Gemini Exit code:", event.exitCode);
        break;
      case "error":
        console.error("Gemini Failed:", event.error);
        break;
    }
  }

  await sandbox.exec("pkill -f vite");

  // Now start the server ourselves with startProcess
  console.log("Starting the server...");
  const serverProcess = await sandbox.startProcess("npm run dev");

  // Wait for server to be ready by monitoring logs
  const logStream = await sandbox.streamProcessLogs(serverProcess.id);
  let serverReady = false;
  let allLogs: string[] = [];

  console.log("Waiting for server to start...");

  try {
    for await (const log of parseSSEStream<LogEvent>(logStream)) {
      const logData = log.data || "";
      allLogs.push(logData);
      // console.log("LOG:", log);

      // Check if server is ready (look for common server ready messages)
      if (
        logData.includes("listening") ||
        logData.includes("started") ||
        logData.includes("Server running") ||
        logData.includes("ready") ||
        logData.includes("8080")
      ) {
        console.log("✓ Server appears to be ready!");
        serverReady = true;
        break;
      }
    }
  } catch (error) {
    console.error("Error streaming logs:", error);
  }

  (await sandbox.isPortExposed(8080)) && (await sandbox.unexposePort(8080));

  console.log("Exposing port...");
  const previewUrl = await sandbox.exposePort(8080, { hostname });

  return c.json({
    previewUrl: previewUrl.url,
    serverReady,
  });
});

// export default app;

export default {
  fetch: async (
    req: Request,
    env: CloudflareBindings,
    ctx: ExecutionContext
  ) => {
    const proxyResponse = await proxyToSandbox(req, env);

    if (proxyResponse) return proxyResponse;

    return app.fetch(req, env, ctx);
  },
};
