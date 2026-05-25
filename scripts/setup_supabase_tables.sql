-- Complete Supabase Schema Migration from MongoDB
-- Run this script in your Supabase SQL editor to create all tables

-- ============================================
-- 1. USERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);

-- ============================================
-- 2. CONTACT_INQUIRIES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS contact_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  meeting_time TIMESTAMP WITH TIME ZONE NOT NULL,
  property_name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contact_inquiries_email ON contact_inquiries(email);
CREATE INDEX IF NOT EXISTS idx_contact_inquiries_created_at ON contact_inquiries(created_at);

-- ============================================
-- 3. UNIFIED_DATA TABLE (Properties)
-- ============================================
-- Note: The unified_data_DataType_Raghu table already exists in Supabase
-- This section documents the table structure and creates indexes
-- DO NOT CREATE THE TABLE - it already exists

-- Indexes for unified_data_DataType_Raghu (if they don't exist)
CREATE INDEX IF NOT EXISTS idx_unified_data_projectname ON unified_data_DataType_Raghu(projectname);
CREATE INDEX IF NOT EXISTS idx_unified_data_projectlocation ON unified_data_DataType_Raghu(projectlocation);
CREATE INDEX IF NOT EXISTS idx_unified_data_project_type ON unified_data_DataType_Raghu(project_type);
CREATE INDEX IF NOT EXISTS idx_unified_data_areaname ON unified_data_DataType_Raghu(areaname);
CREATE INDEX IF NOT EXISTS idx_unified_data_id ON unified_data_DataType_Raghu(id);
CREATE INDEX IF NOT EXISTS idx_unified_data_grid_score ON unified_data_DataType_Raghu("GRID_Score");

-- Full-text search index for unified_data_DataType_Raghu
CREATE INDEX IF NOT EXISTS idx_unified_data_search ON unified_data_DataType_Raghu USING GIN (
  to_tsvector('english', 
    COALESCE(projectname, '') || ' ' || 
    COALESCE(buildername, '') || ' ' || 
    COALESCE(projectlocation, '') || ' ' || 
    COALESCE(areaname, '')
  )
);

-- ============================================
-- 4. PAYMENT_TRANSACTIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  transaction_id TEXT UNIQUE NOT NULL,
  amount DOUBLE PRECISION NOT NULL,
  currency TEXT DEFAULT 'INR',
  status TEXT NOT NULL, -- pending, success, failed, cancelled
  payment_method TEXT,
  payment_gateway TEXT,
  gateway_transaction_id TEXT,
  order_id TEXT,
  product_info TEXT,
  customer_name TEXT,
  customer_email TEXT,
  customer_phone TEXT,
  customer_address TEXT,
  hash TEXT,
  txnid TEXT,
  mihpayid TEXT,
  mode TEXT,
  bank_ref_num TEXT,
  additional_charges DOUBLE PRECISION,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_user_id ON payment_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_status ON payment_transactions(status);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_created_at ON payment_transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_transaction_id ON payment_transactions(transaction_id);

-- ============================================
-- 5. CHAT_CONVERSATIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS chat_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id), -- For authenticated users (nullable)
  user_session_id TEXT, -- For session-based chat (when user is not authenticated)
  title TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_conversations_user_id ON chat_conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_user_session_id ON chat_conversations(user_session_id);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_created_at ON chat_conversations(created_at);

-- ============================================
-- 6. CHAT_MESSAGES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES chat_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL, -- user, assistant, system
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation_id ON chat_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at);

-- ============================================
-- 7. UPDATE TRIGGERS FOR updated_at
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers to all tables with updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contact_inquiries_updated_at BEFORE UPDATE ON contact_inquiries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_properties_updated_at BEFORE UPDATE ON properties
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payment_transactions_updated_at BEFORE UPDATE ON payment_transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_chat_conversations_updated_at BEFORE UPDATE ON chat_conversations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 8. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================
-- Enable RLS only on tables that need it
-- Note: unified_data_DataType_Raghu table does NOT use RLS (public access for website)

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- Users can only see their own data
CREATE POLICY "Users can view own data" ON users
    FOR SELECT USING (auth.uid() = id);

-- Contact inquiries are insertable by anyone (public form)
CREATE POLICY "Anyone can create contact inquiries" ON contact_inquiries
    FOR INSERT WITH CHECK (true);

-- Payment transactions are viewable by owner
CREATE POLICY "Users can view own payments" ON payment_transactions
    FOR SELECT USING (auth.uid() = user_id);

-- Chat conversations are viewable by owner
CREATE POLICY "Users can view own conversations" ON chat_conversations
    FOR SELECT USING (auth.uid() = user_id);

-- Chat messages are viewable by conversation owner
CREATE POLICY "Users can view messages in own conversations" ON chat_messages
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM chat_conversations
            WHERE chat_conversations.id = chat_messages.conversation_id
            AND chat_conversations.user_id = auth.uid()
        )
    );

COMMENT ON TABLE users IS 'User accounts migrated from MongoDB';
COMMENT ON TABLE contact_inquiries IS 'Contact form submissions migrated from MongoDB';
COMMENT ON TABLE unified_data_DataType_Raghu IS 'Property listings - uses existing unified_data_DataType_Raghu table structure';
COMMENT ON TABLE payment_transactions IS 'Payment transaction records migrated from MongoDB';
COMMENT ON TABLE chat_conversations IS 'Chat conversation records migrated from MongoDB';
COMMENT ON TABLE chat_messages IS 'Chat message records migrated from MongoDB';
