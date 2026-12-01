import app from "./app.js";
import config from "./config/index.js";
import { InitDB } from "./DB/index.js";

const main=async()=>{
    InitDB()
    app.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
});
}


main()