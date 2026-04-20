import { createRestApiServer } from "./core/servers/rest-api.server";

const port = Number.parseInt(process.env.PORT ?? "3000", 10);
const app = createRestApiServer();

app.listen(port, () => {
  console.log(`REST API running on http://localhost:${port}`);
});
