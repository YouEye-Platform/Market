#!/usr/bin/env bash
# LiteLLM's data: its database on the shared PostgreSQL (models, encrypted provider keys, virtual keys, users, teams,
# budgets). The keys are compared without their spend and last use. Spend logs, daily spend and usage, delivery,
# health checks, cron, audit, the performance-alert scheduler and the worker heartbeat change while the app runs, and _prisma_migrations grows with a
# migration: shown, not compared.
. "$(dirname "$0")/../../../scripts/checks/lib.sh"
pg_snapshot litellm _prisma_migrations LiteLLM_SpendLogs LiteLLM_DailyUserSpend LiteLLM_DailyTeamSpend \
  LiteLLM_DailyTagSpend LiteLLM_DailyOrganizationSpend LiteLLM_DailyEndUserSpend LiteLLM_DailyAgentSpend \
  LiteLLM_HealthCheckTable LiteLLM_CronJob LiteLLM_AuditLog LiteLLM_ErrorLogs LiteLLM_SpendLogToolIndex \
  LiteLLM_ManagedObjectTable LiteLLM_ManagedFileTable LiteLLM_ManagedVectorStoresTable LiteLLM_Config \
  LiteLLM_DailyGatewayRequests LiteLLM_DailyModelUsage LiteLLM_ProxyWorkerHeartbeat LiteLLM_SpendLogDelivery \
  LiteLLM_PerformanceAlertState LiteLLM_VerificationToken
# The keys without what using them changes (spend, last use).
echo "select 'pg litellm keys', count(*), md5(coalesce(string_agg(concat_ws('|', token, key_alias, models::text, user_id, team_id,
  expires::text, blocked::text, max_budget::text, created_at::text), E'\\n' order by token), '')) from \"LiteLLM_VerificationToken\";" \
  | box "incus exec youeye-postgres --user 70 --group 70 --env PGOPTIONS='-c default_transaction_read_only=on' -- psql -X -q -At -F ' ' -v ON_ERROR_STOP=1 -U youeye -d litellm"
