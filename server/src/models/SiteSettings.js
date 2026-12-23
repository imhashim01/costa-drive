import mongoose from 'mongoose';
import { localizedString, toJSONClean } from './shared.js';

const placeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    note: { type: localizedString({ maxlength: 120 }), default: () => ({}) },
    pickupAllowed: { type: Boolean, default: false },
    showOnMap: { type: Boolean, default: true },
    isBase: { type: Boolean, default: false },
    // Popular destinations section: places with featured=true and a photo.
    featured: { type: Boolean, default: false },
    image: { type: String, default: '' },
    description: { type: localizedString({ maxlength: 300 }), default: () => ({}) },
    lat: { type: Number, min: -90, max: 90, default: null },
    lng: { type: Number, min: -180, max: 180, default: null },
  },
  { _id: true, toJSON: toJSONClean },
);

const benefitSchema = new mongoose.Schema(
  {
    icon: { type: String, default: 'badge-check' },
    title: { type: localizedString({ maxlength: 80 }), default: () => ({}) },
    text: { type: localizedString({ maxlength: 240 }), default: () => ({}) },
  },
  { _id: false },
);

const siteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    company: {
      brandName: { type: String, default: 'Taxi Selva', maxlength: 60 },
      tagline: { type: String, default: '', maxlength: 60 },
      yearsExperience: { type: Number, min: 0, max: 100, default: null }, // e.g. 15 → "15 años de experiencia" // small line under the logo, e.g. "Empuriabrava"
      legalName: { type: String, default: '', maxlength: 160 },
      taxId: { type: String, default: '', maxlength: 30 }, // NIF/CIF
      registryInfo: { type: String, default: '', maxlength: 300 },
      licenseInfo: { type: String, default: '', maxlength: 300 }, // taxi licence number(s)
      address: { type: String, default: '', maxlength: 300 },
      logo: { type: String, default: '' },
    },
    contact: {
      phone: { type: String, default: '', maxlength: 30 }, // E.164, e.g. +34600000000
      phoneDisplay: { type: String, default: '', maxlength: 30 },
      whatsapp: { type: String, default: '', maxlength: 30 }, // digits with country code
      email: { type: String, default: '', maxlength: 254 },
      showEmail: { type: Boolean, default: false },
      openingHours: { type: localizedString({ maxlength: 160 }), default: () => ({}) },
      available24h: { type: Boolean, default: false },
    },
    social: {
      instagram: { type: String, default: '' },
      facebook: { type: String, default: '' },
      tripadvisor: { type: String, default: '' },
      google: { type: String, default: '' },
    },
    // The business's REAL rating on its Google profile, typed in by the owner (link = social.google).
    googleReviews: {
      rating: { type: Number, min: 1, max: 5, default: null },
      count: { type: Number, min: 0, default: null },
    },
    hero: {
      eyebrow: { type: localizedString({ maxlength: 80 }), default: () => ({}) },
      titleStart: { type: localizedString({ maxlength: 80 }), default: () => ({}) },
      titleHighlight: { type: localizedString({ maxlength: 80 }), default: () => ({}) },
      titleEnd: { type: localizedString({ maxlength: 80 }), default: () => ({}) },
      subtitle: { type: localizedString({ maxlength: 300 }), default: () => ({}) },
      image: { type: String, default: '' },
    },
    about: {
      text: { type: localizedString({ maxlength: 2000 }), default: () => ({}) },
      image: { type: String, default: '' },
    },
    heroHighlights: { type: [benefitSchema], default: [] },
    benefits: { type: [benefitSchema], default: [] },
    places: { type: [placeSchema], default: [] },
    booking: {
      restrictPickupToPlaces: { type: Boolean, default: true },
      minLeadMinutes: { type: Number, min: 0, max: 10080, default: 60 },
      maxAdvanceDays: { type: Number, min: 1, max: 730, default: 365 },
      maxPassengers: { type: Number, min: 1, max: 16, default: 8 },
      maxChildSeats: { type: Number, min: 0, max: 4, default: 3 },
      paymentNote: { type: localizedString({ maxlength: 160 }), default: () => ({}) },
    },
    legal: {
      privacyPolicyVersion: { type: String, default: '0-draft' },
      dpoContact: { type: String, default: '' },
      legalReviewed: { type: Boolean, default: false },
    },
    seo: {
      siteUrl: { type: String, default: '' },
      defaultDescription: { type: localizedString({ maxlength: 300 }), default: () => ({}) },
      areaServed: { type: [String], default: [] },
    },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: toJSONClean },
);

siteSettingsSchema.statics.getSingleton = async function getSingleton() {
  return (await this.findOne({ key: 'default' })) || this.create({ key: 'default' });
};

export const SiteSettings = mongoose.model('SiteSettings', siteSettingsSchema);
