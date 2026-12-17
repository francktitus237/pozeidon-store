// Schéma SQLite — miroir de schema.ts (pg-core) pour le dev local.
// Les formes de données doivent rester identiques : json→text, boolean→integer,
// timestamp→integer(mode:"timestamp").

import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const categories = sqliteTable("categories", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  image: text("image"),
});

export const products = sqliteTable("products", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  reference: text("reference").notNull(),
  description: text("description"),
  price: integer("price").notNull(), // FCFA
  promoPrice: integer("promo_price"),
  stock: integer("stock").notNull().default(0),
  status: text("status").notNull().default("in_stock"),
  categoryId: text("category_id")
    .notNull()
    .references(() => categories.id),
  images: text("images", { mode: "json" }).notNull().default([]),
  videoUrl: text("video_url"),
  installationAvailable: integer("installation_available", {
    mode: "boolean",
  })
    .notNull()
    .default(false),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const productReviews = sqliteTable("product_reviews", {
  id: text("id").primaryKey(),
  productId: text("product_id")
    .notNull()
    .references(() => products.id),
  name: text("name").notNull(),
  rating: integer("rating").notNull(), // 1 à 5
  text: text("text").notNull(),
  approved: integer("approved", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const newsletterSubscribers = sqliteTable("newsletter_subscribers", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const stockAlerts = sqliteTable("stock_alerts", {
  id: text("id").primaryKey(),
  productId: text("product_id")
    .notNull()
    .references(() => products.id),
  phone: text("phone").notNull(),
  email: text("email"),
  notifiedAt: integer("notified_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const promoCodes = sqliteTable("promo_codes", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  percent: integer("percent").notNull(), // remise en %
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  maxUses: integer("max_uses"),
  usedCount: integer("used_count").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const orders = sqliteTable("orders", {
  id: text("id").primaryKey(),
  number: text("number").notNull().unique(),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  whatsapp: text("whatsapp"),
  email: text("email"),
  city: text("city").notNull(),
  district: text("district").notNull(),
  landmark: text("landmark"),
  items: text("items", { mode: "json" }).notNull(),
  subtotal: integer("subtotal").notNull(),
  deliveryFee: integer("delivery_fee").notNull().default(0),
  total: integer("total").notNull(),
  paymentMethod: text("payment_method").notNull(),
  promoCode: text("promo_code"),
  discount: integer("discount").notNull().default(0),
  status: text("status").notNull().default("pending"),
  paymentTransId: text("payment_trans_id"),
  paymentStatus: text("payment_status"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const files = sqliteTable("files", {
  id: text("id").primaryKey(),
  mime: text("mime").notNull(),
  data: text("data").notNull(), // base64 — persiste sans volume Docker
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const installationRequests = sqliteTable("installation_requests", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  city: text("city").notNull(),
  district: text("district").notNull(),
  placeType: text("place_type").notNull(),
  hasKit: integer("has_kit", { mode: "boolean" }).notNull().default(false),
  kitType: text("kit_type"),
  preferredDate: text("preferred_date"),
  description: text("description"),
  photoUrl: text("photo_url"),
  status: text("status").notNull().default("new"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});
