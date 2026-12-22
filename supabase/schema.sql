-- DreamForge 3D Print Database Schema

-- Create Orders Table
CREATE TABLE public.orders (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    customer_name TEXT NOT NULL,
    item_description TEXT NOT NULL,
    type TEXT NOT NULL,
    due_date DATE,
    notes TEXT,
    filament_grams NUMERIC DEFAULT 0 NOT NULL,
    print_hours NUMERIC DEFAULT 0 NOT NULL,
    status TEXT DEFAULT 'pending' NOT NULL,
    production_cost NUMERIC DEFAULT 0 NOT NULL,
    quoted_price NUMERIC DEFAULT 0 NOT NULL,
    failed_prints JSONB DEFAULT '[]'::jsonb NOT NULL,
    is_outsourced BOOLEAN DEFAULT false NOT NULL,
    outsourced_vendor TEXT,
    customer_phone TEXT,
    customer_email TEXT,
    delivery_address TEXT,
    order_mode TEXT,
    enquiry_details JSONB
);

COMMENT ON COLUMN public.orders.enquiry_details IS
    'Structured website project questionnaire. A human-readable copy is also stored in notes for PrintDesk Pro.';
CREATE INDEX IF NOT EXISTS orders_website_enquiry_created_idx
    ON public.orders (created_at DESC) WHERE order_mode = 'enquiry';

-- Set up Row Level Security (RLS) for Orders
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Create policy to allow public access (for development)
-- In production, you would restrict this to authenticated users
CREATE POLICY "Allow public access for orders" ON public.orders FOR ALL USING (true) WITH CHECK (true);

-- Create Pricing Rates Table
CREATE TABLE public.pricing_rates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    filament_cost_per_gram NUMERIC DEFAULT 2.0 NOT NULL,
    machine_rate_per_hour NUMERIC DEFAULT 15.0 NOT NULL,
    electricity_rate_per_hour NUMERIC DEFAULT 5.0 NOT NULL,
    maintenance_pct NUMERIC DEFAULT 10.0 NOT NULL,
    risk_pct NUMERIC DEFAULT 5.0 NOT NULL,
    labour_pct NUMERIC DEFAULT 20.0 NOT NULL,
    design_pct NUMERIC DEFAULT 0.0 NOT NULL,
    packaging_flat NUMERIC DEFAULT 50.0 NOT NULL,
    profit_margin_pct NUMERIC DEFAULT 30.0 NOT NULL
);

-- Set up Row Level Security (RLS) for Pricing Rates
ALTER TABLE public.pricing_rates ENABLE ROW LEVEL SECURITY;

-- Create policy to allow public access (for development)
CREATE POLICY "Allow public access for pricing_rates" ON public.pricing_rates FOR ALL USING (true) WITH CHECK (true);

-- Function to handle `updated_at` automatically
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_orders_modtime
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

CREATE TRIGGER update_pricing_rates_modtime
BEFORE UPDATE ON public.pricing_rates
FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

-- Create table for curated 3D models
CREATE TABLE public.trending_models (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    platform TEXT NOT NULL,                    -- 'Printables' or 'MakerWorld'
    external_id TEXT NOT NULL,                 -- Original model ID
    title TEXT NOT NULL,
    creator TEXT,
    model_url TEXT NOT NULL UNIQUE,
    image_url TEXT,
    likes_count INTEGER DEFAULT 0,
    downloads_count INTEGER DEFAULT 0,
    posted_to_ig BOOLEAN DEFAULT false,        -- Track Instagram status
    scraped_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    topic TEXT                                 -- Track which topic was scraped
);

-- Index for fast status querying
CREATE INDEX idx_trending_models_posted ON public.trending_models(posted_to_ig);

-- Set up Row Level Security (RLS) for Trending Models
ALTER TABLE public.trending_models ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (development mode)
CREATE POLICY "Allow public access for trending_models" ON public.trending_models FOR ALL USING (true) WITH CHECK (true);

-- Create Social Posts Table
CREATE TABLE public.social_posts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    date DATE NOT NULL,
    caption TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    linked_models JSONB DEFAULT '[]'::jsonb,
    status TEXT DEFAULT 'draft' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Set up Row Level Security (RLS) for Social Posts
ALTER TABLE public.social_posts ENABLE ROW LEVEL SECURITY;

-- Create policy to allow public access (for development)
CREATE POLICY "Allow public access for social_posts" ON public.social_posts FOR ALL USING (true) WITH CHECK (true);
