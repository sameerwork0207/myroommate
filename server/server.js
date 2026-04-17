// Server entry point
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import leadRoutes from "./routes/leadRoutes.js";
import listingRoutes from "./routes/listingRoutes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;


// middleware
app.use(cors());
app.use(express.json());

// test route to check server is alive
app.get("/", (req, res) => {
  res.send("API running");
});

// routes
app.use("/api/listings", listingRoutes);
app.use("/api/leads", leadRoutes);

// connect DB
if (!MONGO_URI) {
  console.error("MONGO_URI is missing in environment variables");
  process.exit(1);
}

mongoose
  .connect(MONGO_URI)
  .then(() => console.log("DB connected"))
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  });

// start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
