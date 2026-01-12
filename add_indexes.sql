-- Performance Indexes - Step 1: Add Selective Indexes
-- Run this script manually to add performance indexes

-- LeaderBatch indexes
CREATE INDEX IF NOT EXISTS "LeaderBatch_status_idx" ON "LeaderBatch"("status");
CREATE INDEX IF NOT EXISTS "LeaderBatch_leaderId_status_idx" ON "LeaderBatch"("leaderId", "status");

-- LeaderCustomerAssignment indexes
CREATE INDEX IF NOT EXISTS "LeaderCustomerAssignment_customerId_idx" ON "LeaderCustomerAssignment"("customerId");
CREATE INDEX IF NOT EXISTS "LeaderCustomerAssignment_batchId_status_idx" ON "LeaderCustomerAssignment"("batchId", "status");

-- AgentCustomerAssignment indexes
CREATE INDEX IF NOT EXISTS "AgentCustomerAssignment_agentId_idx" ON "AgentCustomerAssignment"("agentId");
CREATE INDEX IF NOT EXISTS "AgentCustomerAssignment_agentId_status_idx" ON "AgentCustomerAssignment"("agentId", "status");
CREATE INDEX IF NOT EXISTS "AgentCustomerAssignment_customerId_idx" ON "AgentCustomerAssignment"("customerId");

-- ContactLog indexes (replace old one)
DROP INDEX IF EXISTS "ContactLog_batchId_customerId_outcome_idx";
CREATE INDEX IF NOT EXISTS "ContactLog_customerId_idx" ON "ContactLog"("customerId");
CREATE INDEX IF NOT EXISTS "ContactLog_batchId_customerId_idx" ON "ContactLog"("batchId", "customerId");

-- Order indexes (replace old one)
DROP INDEX IF EXISTS "Order_orderDate_idx";
CREATE INDEX IF NOT EXISTS "Order_agentId_idx" ON "Order"("agentId");
CREATE INDEX IF NOT EXISTS "Order_customerId_idx" ON "Order"("customerId");
CREATE INDEX IF NOT EXISTS "Order_agentId_orderDate_idx" ON "Order"("agentId", "orderDate");

-- User indexes
CREATE INDEX IF NOT EXISTS "User_email_idx" ON "User"("email");
CREATE INDEX IF NOT EXISTS "User_is_active_idx" ON "User"("is_active");

-- Verify indexes were created
SELECT 
    tablename, 
    indexname,
    indexdef 
FROM pg_indexes 
WHERE 
    schemaname = 'public' 
    AND (
        tablename IN ('LeaderBatch', 'LeaderCustomerAssignment', 'AgentCustomerAssignment', 'ContactLog', 'Order', 'User')
    )
ORDER BY tablename, indexname;
