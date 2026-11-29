select cron.unschedule(jobid) from cron.job where jobname='kowi-wa-guardian-alert';
drop function if exists kowi_wa_guardian.alert_ceo();
