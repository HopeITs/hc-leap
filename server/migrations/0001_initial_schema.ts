import type { Migration } from './types';

const TABLE = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';

/**
 * Timestamp defaults are `CURRENT_TIMESTAMP(3)`, not `UTC_TIMESTAMP(3)`.
 *
 * They were `UTC_TIMESTAMP(3)`, which reads as the obviously correct choice for a schema
 * that stores UTC everywhere — and it worked, because development runs on MariaDB, which
 * permits an arbitrary expression as a column default. MySQL permits only
 * `CURRENT_TIMESTAMP` and its synonyms, so it rejects `CREATE TABLE accounts` outright:
 * "you have an error in your SQL syntax ... at line 16". Not a subtle difference in
 * behaviour, a schema that cannot be created at all on half the engines this application
 * claims to support, found the first time it met one.
 *
 * The two are the same instant here, which is what makes the substitution safe rather
 * than merely expedient. `CURRENT_TIMESTAMP(3)` is evaluated in the session time zone,
 * and every connection that can insert a row sets `time_zone='+00:00'` first — the pool
 * does it in `applySessionSetup`, the migration runner does it in `connect`. A row
 * inserted through this application is stored in UTC either way.
 *
 * The consequence to keep in mind: a row inserted by a client that did *not* set the
 * session time zone would take that client's zone. That is a reason to keep using the
 * application for writes, not a reason to go back to an expression MySQL will not parse.
 */

export const initialSchema: Migration = {
  version: '0001',
  supersededChecksums: ['077473f2b6639d459a25837d4ae0a4d98246b46e3b3099a5d8aa5ea5c0a003e5'],
  name: 'initial_schema',
  statements: [
    `CREATE TABLE accounts (
      id CHAR(36) NOT NULL,
      email VARCHAR(254) NOT NULL,
      username VARCHAR(64) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      name VARCHAR(80) NOT NULL,
      surname VARCHAR(80) NOT NULL,
      role VARCHAR(20) NOT NULL,
      city VARCHAR(40) NOT NULL,
      status VARCHAR(20) NOT NULL,
      is_owner TINYINT(1) NOT NULL DEFAULT 0,
      -- MySQL has no partial indexes. This column is 1 for the owner and NULL for
      -- everyone else; because unique keys ignore NULL, it permits many non-owners
      -- while rejecting a second owner.
      owner_singleton TINYINT(1) GENERATED ALWAYS AS (IF(is_owner=1,1,NULL)) STORED,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      PRIMARY KEY (id),
      UNIQUE KEY accounts_email_idx (email),
      UNIQUE KEY accounts_username_idx (username),
      UNIQUE KEY accounts_owner_idx (owner_singleton),
      KEY accounts_scope_idx (city, status, role),
      CONSTRAINT accounts_role_chk CHECK (role IN ('master_admin','system_admin','leader','trainer','volunteer','guest')),
      CONSTRAINT accounts_status_chk CHECK (status IN ('Pending Approval','Approved','Rejected'))
    ) ${TABLE}`,

    `CREATE TABLE profiles (
      id CHAR(36) NOT NULL,
      data JSON NOT NULL,
      revision INT NOT NULL DEFAULT 1,
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      PRIMARY KEY (id),
      CONSTRAINT profiles_account_fk FOREIGN KEY (id) REFERENCES accounts(id) ON DELETE CASCADE
    ) ${TABLE}`,

    `CREATE TABLE sessions (
      token_hash CHAR(64) NOT NULL,
      account_id CHAR(36) NOT NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      expires_at DATETIME(3) NOT NULL,
      PRIMARY KEY (token_hash),
      KEY sessions_account_idx (account_id),
      KEY sessions_expiry_idx (expires_at),
      CONSTRAINT sessions_account_fk FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
    ) ${TABLE}`,

    `CREATE TABLE audit_events (
      id BIGINT NOT NULL AUTO_INCREMENT,
      actor_id CHAR(36) NULL,
      action VARCHAR(80) NOT NULL,
      target_id CHAR(36) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      PRIMARY KEY (id)
    ) ${TABLE}`,

    `CREATE TABLE program_entries (
      id CHAR(36) NOT NULL,
      kind VARCHAR(20) NOT NULL,
      data JSON NOT NULL,
      author_id CHAR(36) NOT NULL,
      publication_status VARCHAR(20) NOT NULL DEFAULT 'pending',
      revision INT NOT NULL DEFAULT 1,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      PRIMARY KEY (id),
      KEY program_entries_scope_idx (kind, publication_status, created_at),
      KEY program_entries_author_idx (author_id),
      CONSTRAINT program_entries_author_fk FOREIGN KEY (author_id) REFERENCES accounts(id) ON DELETE RESTRICT,
      CONSTRAINT program_entries_kind_chk CHECK (kind IN ('event','initiative')),
      CONSTRAINT program_entries_status_chk CHECK (publication_status IN ('pending','published','rejected'))
    ) ${TABLE}`,

    `CREATE TABLE site_settings (
      singleton_id INT NOT NULL,
      data JSON NOT NULL,
      revision INT NOT NULL DEFAULT 1,
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      PRIMARY KEY (singleton_id),
      CONSTRAINT site_settings_singleton_chk CHECK (singleton_id = 1)
    ) ${TABLE}`,

    `CREATE TABLE visit_passes (
      id CHAR(36) NOT NULL,
      requester_id CHAR(36) NOT NULL,
      target_id CHAR(36) NOT NULL,
      pass_type VARCHAR(20) NOT NULL,
      status VARCHAR(20) NOT NULL,
      duration VARCHAR(20) NULL,
      message TEXT NOT NULL,
      requested_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      approved_at DATETIME(3) NULL,
      expires_at DATETIME(3) NULL,
      PRIMARY KEY (id),
      UNIQUE KEY visit_passes_pair_idx (requester_id, target_id),
      KEY visit_passes_participants_idx (requester_id, target_id, status),
      KEY visit_passes_target_idx (target_id),
      CONSTRAINT visit_passes_requester_fk FOREIGN KEY (requester_id) REFERENCES accounts(id) ON DELETE CASCADE,
      CONSTRAINT visit_passes_target_fk FOREIGN KEY (target_id) REFERENCES accounts(id) ON DELETE CASCADE,
      CONSTRAINT visit_passes_type_chk CHECK (pass_type IN ('request','invitation')),
      CONSTRAINT visit_passes_status_chk CHECK (status IN ('pending','approved','rejected','revoked')),
      CONSTRAINT visit_passes_duration_chk CHECK (duration IS NULL OR duration IN ('1_day','3_days','1_week','1_month','permanent'))
    ) ${TABLE}`,

    `CREATE TABLE submissions (
      id CHAR(36) NOT NULL,
      actor_id CHAR(36) NOT NULL,
      kind VARCHAR(30) NOT NULL,
      payload JSON NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'received',
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      PRIMARY KEY (id),
      KEY submissions_queue_idx (kind, status, created_at),
      KEY submissions_actor_idx (actor_id),
      CONSTRAINT submissions_actor_fk FOREIGN KEY (actor_id) REFERENCES accounts(id) ON DELETE RESTRICT,
      CONSTRAINT submissions_kind_chk CHECK (kind IN ('contact','resource_notify','resource_suggestion','lobby_notify','lobby_suggestion')),
      CONSTRAINT submissions_status_chk CHECK (status IN ('received','reviewed','resolved'))
    ) ${TABLE}`,

    `CREATE TABLE attachments (
      id CHAR(36) NOT NULL,
      owner_id CHAR(36) NOT NULL,
      attachment_kind VARCHAR(30) NOT NULL,
      original_name VARCHAR(160) NOT NULL,
      media_type VARCHAR(40) NOT NULL,
      size_bytes INT NOT NULL,
      sha256 CHAR(64) NOT NULL,
      content MEDIUMBLOB NOT NULL,
      bound TINYINT(1) NOT NULL DEFAULT 0,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      PRIMARY KEY (id),
      KEY attachments_owner_idx (owner_id, created_at),
      CONSTRAINT attachments_owner_fk FOREIGN KEY (owner_id) REFERENCES accounts(id) ON DELETE CASCADE,
      CONSTRAINT attachments_kind_chk CHECK (attachment_kind IN ('smart_goals','crystal_assessment')),
      CONSTRAINT attachments_media_chk CHECK (media_type = 'application/pdf'),
      CONSTRAINT attachments_size_chk CHECK (size_bytes BETWEEN 5 AND 5242880)
    ) ${TABLE}`,

    `CREATE TABLE chess_invitations (
      id CHAR(36) NOT NULL,
      sender_id CHAR(36) NOT NULL,
      target_id CHAR(36) NOT NULL,
      time_control VARCHAR(10) NOT NULL,
      preferred_color VARCHAR(10) NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'pending',
      room_id CHAR(36) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      responded_at DATETIME(3) NULL,
      PRIMARY KEY (id),
      KEY chess_invitations_participant_idx (sender_id, target_id, status, created_at),
      KEY chess_invitations_target_idx (target_id),
      CONSTRAINT chess_invitations_sender_fk FOREIGN KEY (sender_id) REFERENCES accounts(id) ON DELETE CASCADE,
      CONSTRAINT chess_invitations_target_fk FOREIGN KEY (target_id) REFERENCES accounts(id) ON DELETE CASCADE,
      CONSTRAINT chess_invitations_time_chk CHECK (time_control IN ('none','1m','3m','5m','10m')),
      CONSTRAINT chess_invitations_color_chk CHECK (preferred_color IN ('white','black','random')),
      CONSTRAINT chess_invitations_status_chk CHECK (status IN ('pending','accepted','declined','cancelled')),
      CONSTRAINT chess_invitations_distinct_chk CHECK (sender_id <> target_id)
    ) ${TABLE}`,

    `CREATE TABLE chess_rooms (
      id CHAR(36) NOT NULL,
      white_id CHAR(36) NOT NULL,
      black_id CHAR(36) NOT NULL,
      invitation_id CHAR(36) NULL,
      time_control VARCHAR(10) NOT NULL,
      pgn TEXT NOT NULL,
      fen VARCHAR(120) NOT NULL,
      turn CHAR(1) NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'active',
      winner VARCHAR(10) NULL,
      end_reason VARCHAR(40) NULL,
      draw_offered_by CHAR(1) NULL,
      revision INT NOT NULL DEFAULT 1,
      white_remaining_ms BIGINT NULL,
      black_remaining_ms BIGINT NULL,
      last_move_at DATETIME(3) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      completed_at DATETIME(3) NULL,
      PRIMARY KEY (id),
      UNIQUE KEY chess_rooms_invitation_idx (invitation_id),
      KEY chess_rooms_participant_idx (white_id, black_id, status, updated_at),
      KEY chess_rooms_black_idx (black_id),
      CONSTRAINT chess_rooms_white_fk FOREIGN KEY (white_id) REFERENCES accounts(id) ON DELETE RESTRICT,
      CONSTRAINT chess_rooms_black_fk FOREIGN KEY (black_id) REFERENCES accounts(id) ON DELETE RESTRICT,
      CONSTRAINT chess_rooms_invitation_fk FOREIGN KEY (invitation_id) REFERENCES chess_invitations(id) ON DELETE SET NULL,
      CONSTRAINT chess_rooms_time_chk CHECK (time_control IN ('none','1m','3m','5m','10m')),
      CONSTRAINT chess_rooms_turn_chk CHECK (turn IN ('w','b')),
      CONSTRAINT chess_rooms_status_chk CHECK (status IN ('active','completed')),
      CONSTRAINT chess_rooms_winner_chk CHECK (winner IS NULL OR winner IN ('w','b','draw')),
      CONSTRAINT chess_rooms_draw_chk CHECK (draw_offered_by IS NULL OR draw_offered_by IN ('w','b')),
      CONSTRAINT chess_rooms_distinct_chk CHECK (white_id <> black_id)
    ) ${TABLE}`,

    `CREATE TABLE chess_messages (
      id CHAR(36) NOT NULL,
      room_id CHAR(36) NOT NULL,
      sender_id CHAR(36) NOT NULL,
      message VARCHAR(500) NOT NULL,
      is_reaction TINYINT(1) NOT NULL DEFAULT 0,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      PRIMARY KEY (id),
      KEY chess_messages_room_idx (room_id, created_at),
      KEY chess_messages_sender_idx (sender_id),
      CONSTRAINT chess_messages_room_fk FOREIGN KEY (room_id) REFERENCES chess_rooms(id) ON DELETE CASCADE,
      CONSTRAINT chess_messages_sender_fk FOREIGN KEY (sender_id) REFERENCES accounts(id) ON DELETE CASCADE
    ) ${TABLE}`,
  ],
};
