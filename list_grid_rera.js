// list_grid_rera.js
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env' });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Supabase config missing');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
  const { data, error } = await supabase
    .from('unified_data_datatype_raghu')
    .select('rera_number, grid_score, grid_score_breakdown, GRID_Score, GRID_Score_Breakdown');

  if (error) {
    console.error('Supabase error:', error);
    process.exit(1);
  }

  const reraIds = data
    .filter(row => row.rera_number && (
      row.grid_score != null || row.GRID_Score != null ||
      row.grid_score_breakdown != null || row.GRID_Score_Breakdown != null
    ))
    .map(row => row.rera_number);

  console.log('RERA IDs with GRID score data:');
  console.log(reraIds.join('\n'));
}

main();
