import z from "zod";

export const settingsSchema = z.object({
  site_name: z.string().min(1, "Site name is required"),
  site_logo_url: z.string().url("Invalid URL").optional(),
  site_logo_public_id: z.string().optional(),
  site_favicon_url: z.string().url("Invalid URL").optional(),
  contact_email: z.string().email("Invalid email address").optional(),
  contact_phone: z.string().optional(),
  address: z.string().optional(),
  facebook_url: z.string().array().min(1, "Invalid URL"),
  twitter_url: z.string().array().min(1, "Invalid URL"),
  instagram_url: z.string().array().min(1, "Invalid URL"),
  linkedin_url: z.string().array().min(1, "Invalid URL"),
  maintenance_mode: z.boolean(),
});

export const updateSettingsSchema = settingsSchema.partial();
