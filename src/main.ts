import "dotenv/config";
import { web } from "./application/web";
import { logger } from "./application/logging";

web.listen(process.env.PORT || 3000, () => {
    logger.info("Listening on port " + (process.env.PORT || 3000));
});
