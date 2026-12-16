import { app } from "./app.js";
import { config } from "./utils/config.js";

app.listen(config.port, () => console.log(`API de MedicAlert RD en http://localhost:${config.port}/api`));
