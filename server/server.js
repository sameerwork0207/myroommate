import dotenv from "dotenv";
import app from "./app.js";
import { connectToDatabase } from "./db.js";

dotenv.config();

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

connectToDatabase(MONGO_URI)
  .then(() => console.log("DB connected"))
  .catch((err) => {
    console.error(err.message);
    process.exit(1);
  });

// start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
