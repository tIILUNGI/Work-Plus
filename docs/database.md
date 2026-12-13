# Database — WORKPULSE AI

## Engine
PostgreSQL + Drizzle ORM. Version-controlled migrations in `packages/database/src/migrations`.

## Conventions
- UUID primary keys (`id`).
- `created_at`, `updated_at` timestamps (timestamptz).
- Foreign keys with explicit ON DELETE behavior.
- Indexes on tenant IDs, FKs, status, assignee, due dates, lookup columns.
- Soft delete (`deleted_at`) where recovery/audit is needed.
- Tenant isolation: organizational data carries `workspace_id` and/or `organization_id`.

## Core tables (planned/implemented)
- Identity: `users`, `user_profiles`, `user_sessions`, `user_preferences`
- Tenancy: `workspaces`, `organizations`, `workspace_members`, `memberships`, `invitations`
- Structure: `departments`, `teams`, `team_members`
- Projects: `projects`, `project_members`, `project_teams`, `project_goals`, `project_milestones`
- Tasks/workflow: `tasks`, `task_statuses`, `task_transitions`, `task_assignees`, `task_dependencies`, `task_subtasks`, `task_labels`, `task_label_assignments`, `task_comments`, `task_attachments`, `task_activity_logs`, `task_time_entries`
- Collaboration: `notifications`, `notification_preferences`, `mentions`
- Analytics/AI: `metric_snapshots`, `project_health_snapshots`, `ai_analyses`, `ai_recommendations`, `ai_usage`, `weekly_summaries`
- Audit/Commercial: `audit_logs`, `plans`, `plan_features`, `subscriptions`, `subscription_events`, `usage_counters`

## Integrity rules
- Task must belong to a project in the same workspace/org.
- Assignee must be an authorized project/workspace member.
- Status transitions must exist in project workflow (or default).
- Membership/invitation uniqueness per workspace/org+email.
- Attachment binary stored in private object storage; DB stores metadata only.

## Migrations
- Generate: `npm run db:generate`
- Apply: `npm run db:migrate`
- Never edit applied migrations; add new ones.
