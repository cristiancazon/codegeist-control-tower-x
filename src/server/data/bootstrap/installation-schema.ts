export const INSTALLATION_DEMO_SCHEMA_VERSION = 4;

export const installationDemoMigrations = [
  ['v004_01_create_ctx_demo_setup', `CREATE TABLE IF NOT EXISTS ctx_demo_setup (
    project_id CHAR(36) PRIMARY KEY,
    cloud_id CHAR(36) NOT NULL,
    jira_project_id VARCHAR(80) NOT NULL,
    issue_type_id VARCHAR(80) NOT NULL,
    reviewer_account_id VARCHAR(128),
    reviewer_claimed BOOLEAN NOT NULL DEFAULT FALSE,
    reviewer_assigned_at DATETIME(3),
    created_at DATETIME(3) NOT NULL,
    UNIQUE KEY uq_demo_setup_jira (cloud_id, jira_project_id)
  ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin`],
] as const;
