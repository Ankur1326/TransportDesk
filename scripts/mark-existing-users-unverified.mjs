#!/usr/bin/env node
/**
 * Dry-run by default. Back up the database before running without --dry-run.
 *
 * MONGODB_URI="mongodb+srv://..." [MONGODB_DB_NAME=UTS] \
 *   node scripts/mark-existing-users-unverified.mjs [--apply]
 */
import mongoose from "mongoose";

const dry = !process.argv.includes("--apply");
const { MONGODB_URI, MONGODB_DB_NAME = "UTS" } = process.env;
if (!MONGODB_URI) throw new Error("Set MONGODB_URI");

await mongoose.connect(`${MONGODB_URI}/${MONGODB_DB_NAME}`);
const users = mongoose.connection.collection("users");
const alreadyUnverified = await users.countDocuments({ isVerified: false });
const toMigrate = await users.countDocuments({ isVerified: true });

console.log(`already unverified: ${alreadyUnverified}`);
console.log(`will mark unverified: ${toMigrate}`);

if (!dry) {
  const result = await users.updateMany(
    { isVerified: true },
    { $set: { isVerified: false } }
  );
  console.log(`updated: ${result.modifiedCount}`);
} else {
  console.log("dry run - no users updated");
}

await mongoose.disconnect();
