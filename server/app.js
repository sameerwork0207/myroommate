import express from "express";
import cors from "cors";
import leadRoutes from "./routes/leadRoutes.js";
import listingRoutes from "./routes/listingRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import authRoutes from "./routes/authRoutes.js";

export const createApp = () => {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/", (req, res) => {
    res.send("API running");
  });

  app.use("/api/users", userRoutes);
  app.use("/api/listings", listingRoutes);
  app.use("/api/leads", leadRoutes);
  app.use("/api/auth", authRoutes);

  return app;
};

export default createApp();
