import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: String,
  phone: String,
  role: {
    type: String,
    enum: ["student", "owner", "admin"]
  }
});

export default mongoose.model("User", userSchema);