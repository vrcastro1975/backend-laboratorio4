import { createRestApiServer } from "./core/servers/rest-api.server";
import { connectMongoose } from "./dals/mongo/mongoose.connection";

const port = Number.parseInt(process.env.PORT ?? "3000", 10);
const app = createRestApiServer();

const startServer = async () => {
  await connectMongoose();

  app.listen(port, () => {
    console.log(`REST API running on http://localhost:${port}`);
  });
};

void startServer();
