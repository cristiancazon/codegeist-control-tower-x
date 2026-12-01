import type { SqlMigration } from '../data/sql/schema';

export const privacySchemaVersion = 5;

export const privacyMigrations: readonly SqlMigration[] = [
  ['privacy_01_create_ctx_privacy_job', `CREATE TABLE IF NOT EXISTS ctx_privacy_job (
    id INT PRIMARY KEY, lease_token CHAR(36), lease_until DATETIME(3), next_report_at DATETIME(3)
  )`],
  ['privacy_02_create_ctx_privacy_account', `CREATE TABLE IF NOT EXISTS ctx_privacy_account (
    account_id VARCHAR(128) PRIMARY KEY, next_report_at DATETIME(3) NOT NULL,
    pending_action VARCHAR(8), action_not_before DATETIME(3), action_erased TINYINT NOT NULL DEFAULT 0,
    KEY idx_privacy_action (pending_action, action_not_before, account_id)
  ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin`],
  ['privacy_03_nullable_role_grantor', 'ALTER TABLE ctx_project_role MODIFY COLUMN granted_by VARCHAR(128) NULL'],
  ['privacy_04_nullable_fixture_owner', 'ALTER TABLE ctx_fixture_import MODIFY COLUMN owner_account_id VARCHAR(128) NULL'],
  ['privacy_05_nullable_snapshot_creator', 'ALTER TABLE ctx_data_snapshot MODIFY COLUMN created_by VARCHAR(128) NULL'],
  ['privacy_06_nullable_scenario_creator', 'ALTER TABLE ctx_scenario MODIFY COLUMN created_by VARCHAR(128) NULL'],
  ['privacy_07_nullable_run_requester', 'ALTER TABLE ctx_simulation_run MODIFY COLUMN requested_by VARCHAR(128) NULL'],
  ['privacy_08_nullable_decision_proposer', 'ALTER TABLE ctx_decision MODIFY COLUMN proposed_by VARCHAR(128) NULL'],
  ['privacy_09_add_decision_redaction_flag', 'ALTER TABLE ctx_decision ADD COLUMN IF NOT EXISTS privacy_redacted TINYINT NOT NULL DEFAULT 0'],
];
