import { generateOpenAPIClient } from "./lib/generate-openapi-client.mjs";

await generateOpenAPIClient({ domain: "sse", skipOperations: ["stream_current_user_events"] });
