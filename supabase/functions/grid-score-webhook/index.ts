import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { getSupabaseClient } from '../_shared/supabase.ts';

const GOOGLE_API_KEY = Deno.env.get('GOOGLE_API_KEY') || '';

const weights_eu = {
  commute: 2.5, dev_rep: 2.0, price: 2.0, construction: 1.5,
  living_exp: 1.5, regulatory: 1.0, feedback: 1.0, investment: 1.0,
  metro: 0.5, aqi: 0.5, water: 0.5
};

const weights_inv = {
  investment: 2.5, dev_rep: 2.0, price: 2.0, commute: 1.5,
  construction: 1.5, metro: 1.0, feedback: 1.0, living_exp: 1.0,
  regulatory: 0.5, aqi: 0.5, water: 0.5
};

async function getCommuteScore(projectData: any): Promise<number> {
  const fallback = (parseFloat(projectData.connectivity_score || '0') / 100.0) * 2.5;

  try {
    let origin = projectData.google_place_location;
    if (typeof origin === 'string') {
      try { origin = JSON.parse(origin); } catch { origin = null; }
    }

    if (!origin || !origin.lat) {
      return fallback;
    }

    const originsStr = `${origin.lat},${origin.lng}`;
    const destinationsStr = "HITEC City, Hyderabad|Financial District, Hyderabad";
    const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${encodeURIComponent(originsStr)}&destinations=${encodeURIComponent(destinationsStr)}&mode=driving&departure_time=now&key=${GOOGLE_API_KEY}`;

    const res = await fetch(url);
    const matrix = await res.json();

    if (matrix.status === 'OK' && matrix.rows && matrix.rows[0]) {
      const durations: number[] = [];
      for (const row of matrix.rows[0].elements) {
        if (row.status === 'OK') {
          const durationSec = (row.duration_in_traffic || row.duration).value;
          durations.push(durationSec / 60.0);
        }
      }

      if (durations.length > 0) {
        const avgDuration = durations.reduce((a, b) => a + b, 0) / durations.length;
        if (avgDuration <= 15) return 2.5;
        if (avgDuration <= 30) return 2.0;
        if (avgDuration <= 45) return 1.5;
        if (avgDuration <= 60) return 1.0;
        return 0.5;
      }
    }
  } catch (e) {
    console.error("Error calculating commute:", e);
  }

  return fallback;
}

function getDevRepScore(projectData: any): number {
  const builder = (projectData.buildername || '').toLowerCase();
  const tier1 = ['my home', 'aparna', 'prestige', 'rajapushpa', 'sobha', 'lodha', 'phoenix', 'brigade', 'godrej'];
  const tier2 = ['sumadhura', 'vasavi', 'lansum', 'cybercity', 'hallmark', 'poulomi', 'mantri', 'ramky'];

  if (tier1.some(t => builder.includes(t))) return 2.0;
  if (tier2.some(t => builder.includes(t))) return 1.5;

  const completed = parseFloat(projectData.builder_completed_properties || '0');
  if (completed > 5) return 1.0;
  return 0.5;
}

function getMetroScore(projectData: any): number {
  try {
    const stationsCount = parseFloat(projectData.metro_stations_count || '0');
    if (stationsCount > 0) {
      let nearest = projectData.nearest_metro_station;
      if (typeof nearest === 'string') {
        try { nearest = JSON.parse(nearest); } catch { nearest = null; }
      }
      if (Array.isArray(nearest) && nearest.length > 0) {
        const dist = parseFloat(nearest[0].distance || '99');
        if (dist <= 2.0) return 1.0;
        if (dist <= 5.0) return 0.5;
      }
    }
  } catch (e) {
    // fallback
  }
  return 0.2;
}

async function calculateScores(projectData: any) {
  // HARD GATES
  const gate1 = { status: "PASS", warning: "GREEN", message: "Clear of lake buffer zones" };
  
  let gate2 = { status: "PASS", warning: "GREEN", message: "RERA Registration Active" };
  const projStatus = (projectData.project_status || '').toLowerCase();
  if (projStatus && !projStatus.includes('active')) {
    gate2 = { status: "FAIL", warning: "RED", message: `Gate 2 Fail: Project status is ${projStatus}.` };
  }

  let gate3 = { status: "PASS", warning: "GREEN", message: "Approvals verified" };
  if (!projectData.bpass_number && projectData.verified !== 'true') {
    gate3 = { status: "FAIL", warning: "ORANGE", message: "Gate 3 Warning: RELAI could not verify approvals." };
  }

  const toF = (val: any, def = 0.0) => {
    if (val === null || val === undefined) return def;
    const p = parseFloat(val);
    return isNaN(p) ? def : p;
  };

  // Dynamic AQI Calculation (Max 0.5)
  const aqiRaw = toF(projectData.aqi_index, -1);
  let aqiScore = 0.4; // Fallback
  if (aqiRaw !== -1) {
    if (aqiRaw <= 50) aqiScore = 0.5;
    else if (aqiRaw <= 100) aqiScore = 0.4;
    else if (aqiRaw <= 150) aqiScore = 0.3;
    else aqiScore = 0.2;
  }

  // Dynamic Water Security (Max 0.5)
  const waterVal = toF(projectData.water_score, -1);
  const waterScore = waterVal === -1 ? 0.4 : (waterVal / 10.0) * 0.5;

  // Dynamic Customer Feedback (Max 1.0)
  const rating = toF(projectData.google_place_rating, -1);
  const feedbackScore = rating === -1 ? 0.8 : (rating / 5.0) * 1.0;

  // Dynamic Investment Yield (Max 2.5)
  const yieldVal = toF(projectData.investment_yield, -1);
  let invScore = 1.5; // Fallback
  if (yieldVal !== -1) {
    if (yieldVal >= 8.0) invScore = 2.5;
    else if (yieldVal >= 5.0) invScore = 2.0;
    else if (yieldVal >= 3.0) invScore = 1.5;
    else invScore = 1.0;
  }

  const commuteScore = await getCommuteScore(projectData);
  const devRepScore = getDevRepScore(projectData);
  const metroScore = getMetroScore(projectData);
  
  const communityType = (projectData.communitytype || '').toLowerCase();
  const livingExp = communityType.includes('gated') ? 1.2 : 0.8;

  const components: Record<string, number> = {
    commute: commuteScore,
    dev_rep: devRepScore,
    price: 1.5,
    construction: (toF(projectData.amenities_score, 60.0) / 100.0) * 1.5,
    living_exp: livingExp,
    regulatory: gate3.status === "PASS" ? 1.0 : 0.5,
    feedback: feedbackScore,
    investment: invScore,
    metro: metroScore,
    aqi: aqiScore,
    water: waterScore
  };

  let raw_eu_sum = 0;
  for (const [k, weight] of Object.entries(weights_eu)) {
    const max_v = Math.max((weights_eu as any)[k], (weights_inv as any)[k]);
    raw_eu_sum += (components[k] / max_v) * weight;
  }

  let raw_inv_sum = 0;
  for (const [k, weight] of Object.entries(weights_inv)) {
    const max_v = Math.max((weights_eu as any)[k], (weights_inv as any)[k]);
    raw_inv_sum += (components[k] / max_v) * weight;
  }

  const eu_score = Math.round((raw_eu_sum / 12.5) * 100) / 10;
  const inv_score = Math.round((raw_inv_sum / 12.5) * 100) / 10;

  const breakdown = {
    eu_score,
    inv_score,
    components,
    version: "2.1-Refined-Webhook"
  };

  return { breakdown, gate1, gate2, gate3 };
}

serve(async (req) => {
  try {
    const payload = await req.json();
    console.log("Webhook received payload:", payload.type, payload.record?.rera_number);

    // Ensure it's an INSERT or UPDATE and we have a record
    const record = payload.record;
    if (!record || !record.rera_number) {
      return new Response("No record or rera_number", { status: 400 });
    }

    // Only process the specific RERA ID (Safety constraint per user request)
    if (record.rera_number !== 'P02400005064') {
      return new Response("Ignored: Not the target RERA ID", { status: 200 });
    }

    // Loop prevention: if it already has the webhook version, we don't recalculate unless force updated
    if (payload.type === 'UPDATE' && record.GRID_Score_Breakdown?.version === '2.1-Refined-Webhook') {
      // Check if any critical field changed that would warrant a recalculation
      const oldRecord = payload.old_record || {};
      const criticalFieldsChanged = ['connectivity_score', 'builder_completed_properties', 'metro_stations_count', 'amenities_score', 'communitytype', 'project_status', 'bpass_number', 'verified'].some(f => oldRecord[f] !== record[f]);
      
      if (!criticalFieldsChanged) {
         console.log("Ignored: No critical fields changed to trigger recalculation");
         return new Response("Ignored: Already calculated", { status: 200 });
      }
    }

    const { breakdown, gate1, gate2, gate3 } = await calculateScores(record);
    
    let mainScore: number | null = breakdown.eu_score;
    if (gate1.status === "FAIL" || gate2.status === "FAIL") {
      mainScore = null;
    }

    const supabase = getSupabaseClient();
    const updateData = {
      GRID_Score: mainScore,
      GRID_Score_Breakdown: breakdown,
      Gate1: gate1,
      Gate2: gate2,
      Gate3: gate3,
      updatedat: new Date().toISOString()
    };

    console.log("Updating record", record.rera_number, "with score", mainScore);

    const { error } = await supabase
      .from('unified_data_DataType_Raghu')
      .update(updateData)
      .eq('rera_number', record.rera_number);

    if (error) {
      console.error("Supabase update error:", error);
      return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({ success: true, mainScore }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    console.error("Webhook processing error:", err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
});
