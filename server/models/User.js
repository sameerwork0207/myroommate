import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    phone: {
      type: String,
      required: true,
      trim: true
    },
    role: {
      type: String,
      enum: ["student", "owner", "admin"],
      required: true
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model("User", userSchema);
