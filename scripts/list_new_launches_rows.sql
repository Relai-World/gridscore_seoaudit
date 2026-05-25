-- Rows that appear on /all-properties?possession=new-launches (and /properties-hyderabad?possession=new-launches).
-- Run in Supabase SQL Editor.
-- Uses same logic as the app: valid coordinates, possession in next 3–6 months, project name in new-launches list.
-- Replace "unified_data_DataType_Raghu" with unified_data_datatype_raghu if your table name is lowercase.

WITH possession_parsed AS (
  SELECT
    *,
    CASE
      WHEN possession_date ~ '^[0-9]{1,2}/[0-9]{4}$' THEN date_trunc('month', TO_DATE(possession_date, 'MM/YYYY'))::date
      WHEN possession_date ~ '^[0-9]{1,2}-[0-9]{4}$' THEN date_trunc('month', TO_DATE(possession_date, 'MM-YYYY'))::date
      WHEN possession_date ~ '^[0-9]{1,2}/[0-9]{2}$' THEN date_trunc('month', TO_DATE(possession_date, 'MM/YY'))::date
      WHEN possession_date ~ '^[0-9]{1,2}-[0-9]{2}$' THEN date_trunc('month', TO_DATE(possession_date, 'MM-YY'))::date
      WHEN possession_date ~ '^[0-9]{1,2}/[0-9]{1,2}/[0-9]{4}$' THEN date_trunc('month', TO_DATE(possession_date, 'DD/MM/YYYY'))::date
      WHEN possession_date ~ '^[0-9]{1,2}/[0-9]{1,2}/[0-9]{2}$' THEN date_trunc('month', TO_DATE(possession_date, 'DD/MM/YY'))::date
      ELSE NULL
    END AS possession_month
  FROM "unified_data_DataType_Raghu"
  WHERE possession_date IS NOT NULL AND trim(possession_date) <> ''
),
new_launches_list AS (
  SELECT unnest(ARRAY[
    'THE CASCADES NEOPOLIS', 'Lansum Elena', 'Jain Fairmount Sri Ram Garden 2', 'Vaibhavis Vihaan Shikhara',
    'Riddhis Taranto Towers', 'Modi Paradise Homes', 'Vamsiram Newmark', 'Candeur Twins', 'Vaishnaoi Southwoods',
    'The Prestige City', 'Vertex Viraat', 'Rajapushpa Aurelia', 'Rajapushpa Infina', 'Rajapushpa Casa Luxura',
    'Candeur Lakescape', 'Abinandana Skylark 1', 'Team4 Arka', 'Incor Lake City', 'NSL East Luxoria',
    'E INFRA MOONGLADE', 'AVR Evania', 'Trevita By Cybercity', 'AMARA by Deevyashakti', 'Terminus Aranya',
    'Subishi Serenity Homes', 'Vertex Florenza', 'Sunshine Green Meadows', 'Modi Edifice', 'Bhuvi By Vasavi Buildox',
    'Northstar SP', 'Udaya Skyvert', 'Greenspace Marvel', 'Sri Sindhu Fortune Heights', 'Levonor Egeira',
    'Syamantaka Aurum', 'Terminus The Line', 'Arkala Life', 'Raghava IRIS', 'Sai Sravanthi Pavani Felicity',
    'Svadha Mackennas', 'Casagrand GS Infinity', 'Godrej Madison Avenue', 'Sobha Waterfront', 'Candeur Skyline',
    'Aparna Sunstone', 'The Vermont by Nirvana', 'Hallmark Altus', 'ASBL Broadway', 'Sunyuga Vantara',
    'Sujay Global Elara', 'Tridasa Rise', 'Vajra West City Phase 1', 'One By Msn', 'Ventura Wave',
    'Manju Opus Greens', 'Sylvanor by Bluefin', 'Siva Sai Infra Myra', 'EAPL Sri Tirumala Fortune', 'DSR Park Ridge',
    'Godrej Regal Pavilion', 'Venkatadri Vajras Abode', 'ANVITA HIGH9', 'Vuppala Skyline Imperial', 'NSL Nakshatra',
    'ASPEN by TATTVA', 'Bhanodayas Crystal', 'A Project By Raviraj Infra', 'Asta Meadows', 'Mantoor Mukunda',
    'Akshita Akreya', 'GHR Trivana', 'Lansum El Palacio', 'Satg Natures Edge', 'The Eminent By Ramky',
    'Vaarahi Siri Sampada', 'Namishree Vrindavan', 'Radiant Middle Town', 'Ark Kushak', 'Elegantea Skyven',
    'Vessella serene', 'Ira Urban Ranch', 'Myscape Two One Two', 'One Hyderabad Block D', 'Viksha Aithra',
    'Shree Silver Crest', 'Apr Praveens Serene', 'Pavan S Spark', 'Cyber Nest Orange County', 'Ranjay Hill Side',
    'Sujay Sierra', 'Greater Infra The Crown Villas', 'Speed Ntanya', 'Praneeta The Patio', 'Modi Serene Park',
    'Anmol Aurum', 'Sukhii Tatva', 'Lakefront Sanali Lakeview Terraces', 'Dukes Aika', 'Fuji and Paramount',
    'EKAM by Prosperiti Homes'
  ]) AS project_name
),
date_range AS (
  SELECT
    (date_trunc('month', CURRENT_DATE) + INTERVAL '3 months')::date AS window_start,
    (date_trunc('month', CURRENT_DATE) + INTERVAL '6 months')::date AS window_end
)
SELECT p.id, p.projectname, p.buildername, p.areaname, p.possession_date, p.possession_month,
       p.google_place_id, p.google_place_location
FROM possession_parsed p
JOIN new_launches_list n ON trim(p.projectname) = n.project_name
CROSS JOIN date_range d
WHERE p.possession_month IS NOT NULL
  AND p.possession_month >= d.window_start
  AND p.possession_month <= d.window_end
  AND p.google_place_location IS NOT NULL
  AND trim(p.google_place_location::text) <> ''
  AND (p.google_place_location::jsonb)->>'lat' IS NOT NULL
  AND (p.google_place_location::jsonb)->>'lng' IS NOT NULL
  AND (NULLIF(trim((p.google_place_location::jsonb)->>'lat'), '')::double precision) IS NOT NULL
  AND (NULLIF(trim((p.google_place_location::jsonb)->>'lng'), '')::double precision) IS NOT NULL
  AND (NULLIF(trim((p.google_place_location::jsonb)->>'lat'), '')::double precision) <> 0
  AND (NULLIF(trim((p.google_place_location::jsonb)->>'lng'), '')::double precision) <> 0
ORDER BY p.possession_month, p.projectname;
