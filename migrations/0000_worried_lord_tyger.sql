CREATE TABLE "admin_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" integer,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "blog_admins" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"password" text NOT NULL,
	"email" text NOT NULL,
	"role" text DEFAULT 'admin' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "blog_admins_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "blog_categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "blog_categories_name_unique" UNIQUE("name"),
	CONSTRAINT "blog_categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "blog_post_categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"post_id" integer,
	"category_id" integer
);
--> statement-breakpoint
CREATE TABLE "blog_posts" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"excerpt" text NOT NULL,
	"content" text NOT NULL,
	"featured_image" text,
	"category" text DEFAULT 'Real Estate' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"author_id" integer,
	"published_at" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "blog_posts_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "chat_conversations" (
	"id" text PRIMARY KEY NOT NULL,
	"user_session_id" text NOT NULL,
	"session_id" text NOT NULL,
	"title" text NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" text PRIMARY KEY NOT NULL,
	"conversation_id" text NOT NULL,
	"session_id" text NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"timestamp" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "contact_inquiries" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"email" text NOT NULL,
	"meeting_time" timestamp NOT NULL,
	"property_name" text NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "payment_transactions" (
	"id" text PRIMARY KEY NOT NULL,
	"txnid" text NOT NULL,
	"amount" double precision NOT NULL,
	"product_info" text NOT NULL,
	"user_email" text NOT NULL,
	"user_name" text NOT NULL,
	"user_phone" text NOT NULL,
	"status" text DEFAULT 'initiated' NOT NULL,
	"payment_method" text DEFAULT 'payu',
	"payu_hash" text,
	"response_hash" text,
	"mihpayid" text,
	"mode" text,
	"bank_ref_num" text,
	"additional_charges" double precision DEFAULT 0,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "payment_transactions_txnid_unique" UNIQUE("txnid")
);
--> statement-breakpoint
CREATE TABLE "properties" (
	"id" text PRIMARY KEY NOT NULL,
	"developer_name" text,
	"rera_number" text,
	"project_name" text NOT NULL,
	"construction_status" text,
	"property_type" text NOT NULL,
	"location" text NOT NULL,
	"possession_date" text,
	"is_gated_community" boolean DEFAULT false,
	"total_units" integer,
	"area_size_acres" double precision,
	"configurations" text,
	"min_size_sqft" integer,
	"max_size_sqft" integer,
	"price_per_sqft" double precision,
	"price_per_sqft_otp" double precision,
	"price" double precision DEFAULT 0 NOT NULL,
	"longitude" double precision,
	"latitude" double precision,
	"project_documents_link" text,
	"source" text,
	"builder_contact_info" text,
	"listing_type" text,
	"loan_approved_banks" text[],
	"nearby_locations" text[],
	"remarks_comments" text,
	"amenities" text[],
	"faq" text[],
	"name" text NOT NULL,
	"bedrooms" integer,
	"bathrooms" integer,
	"area" text,
	"description" text,
	"features" text[],
	"images" text[],
	"builder" text,
	"possession" text,
	"rating" double precision,
	"legal_clearance" text,
	"construction_quality" text,
	"water_supply" text,
	"power_backup" text,
	"parking_facilities" text,
	"community_type" text,
	"build_quality" text,
	"investment_potential" text,
	"property_age" text,
	"environmental_features" text,
	"views" text,
	"noise_level" text,
	"connectivity_and_transit" text,
	"medical_facilities" text,
	"educational_institutions" text,
	"shopping_and_entertainment" text,
	"special_features" text[],
	"video_tour" text,
	"virtual_tour" text,
	"site_visit_schedule" text,
	"home_loans" text,
	"maintenance_charges" text,
	"tax_and_charges" text,
	"legal_documents" text[],
	"floor_plans" text[],
	"master_plan" text,
	"relai_rating" double precision,
	"relai_review" text,
	"discounts" text,
	"booking_amount" text,
	"payment_schedule" text,
	"price_per_sft" double precision,
	"price_sheet" text[],
	"area_name" text,
	"builder_name" text,
	"base_project_price" double precision,
	"minimum_budget" double precision,
	"maximum_budget" double precision,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "property_images" (
	"id" serial PRIMARY KEY NOT NULL,
	"property_id" text NOT NULL,
	"image_url" text NOT NULL,
	"image_type" text NOT NULL,
	"image_order" integer DEFAULT 1 NOT NULL,
	"fetched_at" timestamp DEFAULT now(),
	"is_active" boolean DEFAULT true
);
--> statement-breakpoint
CREATE TABLE "user_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"fingerprint" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"password" text NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
ALTER TABLE "admin_sessions" ADD CONSTRAINT "admin_sessions_user_id_blog_admins_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."blog_admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blog_post_categories" ADD CONSTRAINT "blog_post_categories_post_id_blog_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."blog_posts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blog_post_categories" ADD CONSTRAINT "blog_post_categories_category_id_blog_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."blog_categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blog_posts" ADD CONSTRAINT "blog_posts_author_id_blog_admins_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."blog_admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_conversations" ADD CONSTRAINT "chat_conversations_user_session_id_user_sessions_id_fk" FOREIGN KEY ("user_session_id") REFERENCES "public"."user_sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_conversation_id_chat_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."chat_conversations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_images" ADD CONSTRAINT "property_images_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE no action ON UPDATE no action;