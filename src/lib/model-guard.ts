import mongoose from "mongoose";

/**
 * `next dev` keeps compiled Mongoose models across hot reloads. If a model was
 * compiled before a schema path or enum changed, the old copy is reused and
 * can reject or silently drop values. Call this before model registration to
 * throw away a stale copy.
 */
export function dropStaleModel(
  name: string,
  requiredPath: string,
  expectedEnum?: readonly string[]
): void {
  const existing = mongoose.models[name];
  if (!existing) return;

  const path = existing.schema.path(requiredPath);
  const enumValues = path?.options.enum;
  const enumIsStale =
    expectedEnum !== undefined &&
    (!Array.isArray(enumValues) ||
      enumValues.length !== expectedEnum.length ||
      expectedEnum.some((value) => !enumValues.includes(value)));

  if (!path || enumIsStale) {
    mongoose.deleteModel(name);
  }
}
