// Dialect chooser: the same app runs on PostgreSQL (preview sandbox, DATABASE_URL=postgresql://...)
// and MySQL/MariaDB (cPanel production, DATABASE_URL=mysql://...). Pick by URL scheme.
// Exports are typed as the PG tables — the two schemas are structurally identical, and this
// keeps full type inference in app code regardless of the runtime dialect.
import * as pgSchema from "./schema.pg";
import * as mySchema from "./schema.mysql";

export const isMysql = () => (process.env.DATABASE_URL ?? "").startsWith("mysql://");

const s: any = isMysql() ? mySchema : pgSchema;

export const users: typeof pgSchema.users = s.users;
export const consents: typeof pgSchema.consents = s.consents;
export const products: typeof pgSchema.products = s.products;
export const designs: typeof pgSchema.designs = s.designs;
export const orders: typeof pgSchema.orders = s.orders;
export const orderItems: typeof pgSchema.orderItems = s.orderItems;
export const clientSites: typeof pgSchema.clientSites = s.clientSites;
export const contactMessages: typeof pgSchema.contactMessages = s.contactMessages;

export type DesignElement = pgSchema.DesignElement;
