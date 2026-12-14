import { sqliteTable, text, integer, real, index } from "drizzle-orm/sqlite-core";
import type {
  GarmentFitReport,
  PurchaseReport,
  GarmentTags,
} from "@/server/ai/types";

const id = () => text("id").primaryKey();
const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date());

/* ───────────── Identity ───────────── */

export const users = sqliteTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: createdAt(),
});

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(), // sha256 of the cookie token
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
});

/* ───────────── 1 · Personal fashion profile ───────────── */

export type Measurements = {
  chest?: number;
  waist?: number;
  hips?: number;
  shoulders?: number;
  inseam?: number;
};

export type Sizes = {
  tops?: string;
  bottoms?: string;
  dresses?: string;
  outerwear?: string;
  shoes?: string;
};

export const profiles = sqliteTable("profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  heightCm: real("height_cm"),
  weightKg: real("weight_kg"),
  measurements: text("measurements", { mode: "json" }).$type<Measurements>().default({}),
  bodyShape: text("body_shape"),
  faceShape: text("face_shape"),
  skinTone: text("skin_tone"),
  undertone: text("undertone"),
  colourSeason: text("colour_season"),
  styles: text("styles", { mode: "json" }).$type<string[]>().default([]),
  favouriteColours: text("favourite_colours", { mode: "json" }).$type<string[]>().default([]),
  avoidColours: text("avoid_colours", { mode: "json" }).$type<string[]>().default([]),
  fit: text("fit"),
  occasions: text("occasions", { mode: "json" }).$type<string[]>().default([]),
  sizes: text("sizes", { mode: "json" }).$type<Sizes>().default({}),
  brands: text("brands"),
  budget: text("budget"),
  portraitKey: text("portrait_key"), // full-length photo used for try-on
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }),
});

/* ───────────── 3 · Digital wardrobe ───────────── */

/** manual: tagged by the user · pending: being tagged · complete: tagged by a model · failed: tagging failed */
export type AiStatus = "manual" | "pending" | "complete" | "failed";

export const wardrobeItems = sqliteTable(
  "wardrobe_items",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    imageKey: text("image_key").notNull(),
    name: text("name"),
    category: text("category"),
    colour: text("colour"),
    pattern: text("pattern"),
    style: text("style"),
    season: text("season"),
    brand: text("brand"),
    notes: text("notes"),
    aiStatus: text("ai_status").$type<AiStatus>().notNull().default("manual"),
    aiTags: text("ai_tags", { mode: "json" }).$type<GarmentTags | null>(),
    embedding: text("embedding", { mode: "json" }).$type<number[] | null>(),
    createdAt: createdAt(),
  },
  (t) => [index("wardrobe_user_idx").on(t.userId)],
);

/* ───────────── 2 + 4 · Considered pieces (fit analysis + purchase intelligence) ───────────── */

export type Verdict = "buy" | "consider" | "skip";
/** processing: a model is working on it · pending: waiting for a provider to be configured */
export type JobStatus = "processing" | "pending" | "complete" | "failed";

export const considerations = sqliteTable(
  "considerations",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    imageKey: text("image_key").notNull(),
    title: text("title"),
    retailer: text("retailer"),
    priceCents: integer("price_cents"),
    url: text("url"),
    status: text("status").$type<JobStatus>().notNull().default("pending"),
    fitReport: text("fit_report", { mode: "json" }).$type<GarmentFitReport | null>(),
    purchaseReport: text("purchase_report", { mode: "json" }).$type<PurchaseReport | null>(),
    verdict: text("verdict").$type<Verdict | null>(),
    embedding: text("embedding", { mode: "json" }).$type<number[] | null>(),
    errorMessage: text("error_message"),
    provider: text("provider"),
    createdAt: createdAt(),
  },
  (t) => [index("consider_user_idx").on(t.userId)],
);

/* ───────────── 5 · Virtual try-on ───────────── */

export const tryOns = sqliteTable(
  "try_ons",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    personKey: text("person_key").notNull(),
    garmentKey: text("garment_key").notNull(),
    wardrobeItemId: text("wardrobe_item_id"),
    status: text("status").$type<JobStatus>().notNull().default("pending"),
    resultKey: text("result_key"),
    providerJobId: text("provider_job_id"),
    errorMessage: text("error_message"),
    provider: text("provider"),
    createdAt: createdAt(),
  },
  (t) => [index("tryon_user_idx").on(t.userId)],
);

/* ───────────── 6 · Stylists, bookings, payments ───────────── */

/** weekday (0 = Sunday) → list of start hours, in the stylist's local schedule. */
export type WeeklyHours = Record<string, number[]>;

export const stylists = sqliteTable("stylists", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  title: text("title").notNull(),
  city: text("city").notNull(),
  bio: text("bio").notNull(),
  philosophy: text("philosophy"),
  specialties: text("specialties", { mode: "json" }).$type<string[]>().notNull(),
  languages: text("languages", { mode: "json" }).$type<string[]>().notNull(),
  yearsExperience: integer("years_experience").notNull(),
  rating: real("rating").notNull(),
  reviewCount: integer("review_count").notNull(),
  priceCents: integer("price_cents").notNull(),
  currency: text("currency").notNull().default("GBP"),
  sessionMinutes: integer("session_minutes").notNull().default(45),
  weeklyHours: text("weekly_hours", { mode: "json" }).$type<WeeklyHours>().notNull(),
  tone: text("tone").notNull(), // portrait backdrop colour
});

export type BookingStatus = "pending_payment" | "confirmed" | "cancelled" | "completed";

export const bookings = sqliteTable(
  "bookings",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    stylistId: text("stylist_id")
      .notNull()
      .references(() => stylists.id),
    startsAt: integer("starts_at", { mode: "timestamp_ms" }).notNull(),
    durationMin: integer("duration_min").notNull(),
    status: text("status").$type<BookingStatus>().notNull().default("pending_payment"),
    brief: text("brief"),
    priceCents: integer("price_cents").notNull(),
    currency: text("currency").notNull(),
    roomId: text("room_id"),
    createdAt: createdAt(),
  },
  (t) => [index("booking_user_idx").on(t.userId), index("booking_stylist_idx").on(t.stylistId, t.startsAt)],
);

export type PaymentStatus = "requires_payment" | "succeeded" | "failed" | "refunded";

export const payments = sqliteTable("payments", {
  id: id(),
  bookingId: text("booking_id")
    .notNull()
    .references(() => bookings.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(),
  providerRef: text("provider_ref").notNull(),
  amountCents: integer("amount_cents").notNull(),
  currency: text("currency").notNull(),
  status: text("status").$type<PaymentStatus>().notNull(),
  createdAt: createdAt(),
});

export type User = typeof users.$inferSelect;
export type Profile = typeof profiles.$inferSelect;
export type WardrobeItem = typeof wardrobeItems.$inferSelect;
export type Consideration = typeof considerations.$inferSelect;
export type TryOn = typeof tryOns.$inferSelect;
export type Stylist = typeof stylists.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type Payment = typeof payments.$inferSelect;
