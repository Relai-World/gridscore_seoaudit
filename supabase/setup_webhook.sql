-- 1. Create a Webhook Trigger specifically for RERA ID: P02400005064
-- This ensures the Edge Function is only called when this specific project is added or updated.

CREATE OR REPLACE TRIGGER "grid_score_webhook_p02400005064"
  AFTER INSERT OR UPDATE
  ON public."unified_data_DataType_Raghu"
  FOR EACH ROW
  WHEN (NEW.rera_number = 'P02400005064')
  EXECUTE FUNCTION supabase_functions.http_request(
    'https://ihraowxbduhlichzszgk.supabase.co/functions/v1/grid-score-webhook',
    'POST',
    '{"Content-type":"application/json"}',
    '{}',
    '5000'
  );
