import mongoose from 'mongoose';

export const LOCALES = ['es', 'ca', 'en', 'fr', 'de', 'ru', 'nl', 'zh'];
export const DEFAULT_LOCALE = 'es';

/** Sub-schema for text translated into the supported languages. Spanish is the source language. */
export const localizedString = (opts = {}) =>
  new mongoose.Schema(
    Object.fromEntries(
      LOCALES.map((l) => [
        l,
        { type: String, trim: true, maxlength: opts.maxlength ?? 2000, default: '', ...(l === 'es' && opts.required ? { required: true } : {}) },
      ]),
    ),
    { _id: false },
  );

export const VEHICLE_CATEGORIES = ['standard', 'large', 'premium', 'adapted'];

// Removes internal fields from JSON output.
export const toJSONClean = {
  versionKey: false,
  transform(_doc, ret) {
    ret.id = ret._id?.toString();
    delete ret._id;
    return ret;
  },
};
