import type { SqlMigration } from '../data/sql/schema';

export const reviewerMigrations: readonly SqlMigration[] = [
  ['v004_02_create_demo_review_request', `CREATE TABLE IF NOT EXISTS ctx_demo_review_request (
    project_id CHAR(36) NOT NULL,
    account_id VARCHAR(128) NOT NULL,
    token_hash CHAR(64) NOT NULL,
    created_at DATETIME(3) NOT NULL,
    expires_at DATETIME(3) NOT NULL,
    PRIMARY KEY (project_id, account_id),
    UNIQUE KEY uq_reviewer_token (project_id, token_hash),
    KEY idx_review_request_expiry (expires_at)
  ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin`],
];
