import { generateOpenAPIClient } from "./lib/generate-openapi-client.mjs";

await generateOpenAPIClient({
  domain: "appstudio",
  skipOperations: ["stream_studio_agent_invocation_events"],
});
