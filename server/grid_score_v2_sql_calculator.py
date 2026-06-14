import os
import json
import logging
import psycopg2
from psycopg2.extras import RealDictCursor, Json
from dotenv import load_dotenv
import urllib.parse
import re
import math
from datetime import datetime, timedelta
import googlemaps

load_dotenv()

def clean_numeric(val) -> float:
    if val is None:
        return 0.0
    try:
        val_str = str(val).replace(',', '').replace('INR', '').replace('/sft', '').replace('stars', '').strip()
        match = re.search(r'([0-9.]+)', val_str)
        if match:
            return float(match.group(1))
    except:
        pass
    return 0.0

def haversine(lat1, lon1, lat2, lon2) -> float:
    # returns distance in km
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat/2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon/2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

# SQL that fetches a full project row with all JOIN data needed for scoring.
# Uses prefixed aliases (_buildername, _areaname, etc.) to avoid column name
# collisions with identically-named columns on the projects table.
_PROJECT_SELECT_SQL = """
    SELECT
        p.*,
        b.buildername                       AS _buildername,
        b.builder_completed_properties      AS _builder_completed_properties,
        b.google_place_rating               AS _google_place_rating,
        b.google_place_user_ratings_total   AS _google_place_user_ratings_total,
        a.areaname                          AS _areaname,
        a.city                              AS _city,
        (
            SELECT MIN(pc.price_per_sft)
            FROM project_configurations pc
            WHERE pc.project_id = p.project_id AND pc.price_per_sft > 0
        ) AS _min_price_per_sft
    FROM projects p
    LEFT JOIN builders b ON p.builder_id = b.builder_id
    LEFT JOIN areas    a ON p.area_id    = a.area_id
"""

class SupabaseGRIDScoreCalculatorV2:
    """
    GRID Score Calculator V2.0 — targets the new prod 2.0 Supabase schema
    (projects + builders + areas + project_configurations).

    Hard gates: 3 | Sub-factors: 11 | Personas: End-User & Investor
    Writes results to projects."GRID_Score" (numeric) and
    projects."GRID_Score_Breakdown" (jsonb).
    """

    def __init__(self):
        self.db_url = os.getenv('DATABASE_URL')
        self.google_key = os.getenv('GOOGLE_API_KEY')
        self.gmaps = None
        if self.google_key:
            try:
                self.gmaps = googlemaps.Client(key=self.google_key)
            except Exception as e:
                print(f"Failed to initialize Google Maps client: {e}")

        # V2.0 Persona Weights (Max Points)
        self.weights_eu = {
            'commute': 2.5, 'dev_rep': 2.0, 'price': 2.0, 'construction': 1.5,
            'living_exp': 1.5, 'regulatory': 1.0, 'feedback': 1.0, 'investment': 1.0,
            'metro': 0.5, 'aqi': 0.5, 'water': 0.5
        }
        self.weights_inv = {
            'investment': 2.5, 'dev_rep': 2.0, 'price': 2.0, 'commute': 1.5,
            'construction': 1.5, 'metro': 1.0, 'feedback': 1.0, 'living_exp': 1.0,
            'regulatory': 0.5, 'aqi': 0.5, 'water': 0.5
        }

    def get_connection(self):
        if not self.db_url:
            raise ValueError("DATABASE_URL is missing in environment variables")
        db_url = self.db_url
        if 'sslmode' not in db_url and 'supabase.co' in db_url:
            db_url += ('&' if '?' in db_url else '?') + 'sslmode=require'
        return psycopg2.connect(db_url)

    # ------------------------------------------------------------------
    # Schema normaliser
    # ------------------------------------------------------------------

    def _normalize_project(self, row: dict) -> dict:
        """
        Translates a projects+builders+areas JOIN row (new prod 2.0 schema)
        into the flat dict expected by all score-calculation methods.

        Prefixed keys (_buildername, _areaname, …) come from the SELECT aliases
        in _PROJECT_SELECT_SQL and avoid column-name collisions.
        """
        # amenities_tags is a Postgres ARRAY → join into a searchable string
        amenities_tags = row.get('amenities_tags') or []
        if isinstance(amenities_tags, str):
            try:
                amenities_tags = json.loads(amenities_tags)
            except Exception:
                amenities_tags = []
        amenities_str = ' '.join(str(t) for t in amenities_tags).lower()

        # complaint_details: crude complaint count (lines / semicolons)
        complaint_text = str(row.get('complaint_details') or '').strip()
        complaint_count = len([x for x in re.split(r'[;\n]', complaint_text) if x.strip()]) if complaint_text else 0

        # Combine text fields for keyword searches
        specs_text = (row.get('specification') or '') + ' ' + (row.get('construction_material') or '')
        desc_text  = (
            (row.get('onboard_site_notes') or '') + ' ' +
            (row.get('Property_Review') or '') + ' ' +
            (row.get('external_amenities') or '') + ' ' +
            (row.get('usp_notes') or '')
        )

        return {
            # --- Identification ---
            'rera_number':    row.get('rera_number'),
            'projectname':    row.get('projectname'),
            'areaname':       row.get('_areaname') or row.get('micro_market'),
            'projectlocation': row.get('micro_market'),

            # --- Location ---
            'latitude':  row.get('latitude'),
            'longitude': row.get('longitude'),

            # --- Pricing (min from project_configurations) ---
            'price_per_sft': row.get('_min_price_per_sft'),

            # --- Builder (from builders JOIN) ---
            'buildername':               row.get('_buildername'),
            'builder_completed_properties': row.get('_builder_completed_properties'),
            'builder_avg_delay_months':  None,   # not stored in new prod — graceful default
            'builder_complaints_count':  None,   # not stored — use complaint_count proxy

            # --- Migrated score columns (aqi / water / connectivity) ---
            'connectivity_score': row.get('connectivity_score'),
            'aqi_index':          row.get('aqi_index'),
            'water_score':        row.get('water_score'),

            # --- Amenities ---
            'amenities':       amenities_str,
            'amenities_score': row.get('amenities_score'),  # TEXT "80" style

            # --- Text search ---
            'specifications': specs_text,
            'description':    desc_text,

            # --- Living experience (direct numeric columns) ---
            'communitytype':           row.get('communitytype'),
            'totalUnits':              row.get('total_number_of_units'),
            'projectArea':             row.get('total_land_area'),       # acres
            'floor_to_ceiling_height': row.get('floor_to_ceiling_height'),  # ft (numeric)
            'carpet_area_percentage':  row.get('carpet_area_percentage'),    # % (numeric)
            'open_space':              row.get('open_space'),                # % (numeric)
            'ground_vehicle_movement': row.get('ground_vehicle_movement'),   # text

            # --- Construction ---
            'construction_status':   row.get('construction_status'),
            'construction_material': row.get('construction_material'),

            # --- Feedback (google_place fields moved to builders table in new prod) ---
            'google_place_rating':             row.get('_google_place_rating'),
            'google_place_user_ratings_total': row.get('_google_place_user_ratings_total'),

            # --- Regulatory (graceful if not yet populated) ---
            'verified':              row.get('verified'),
            'bpass_number':          row.get('bpass_number'),
            'rera_qrp_compliance':   row.get('rera_qrp_compliance'),
            'rera_complaints_count': complaint_count or row.get('rera_complaints_count'),
            'oc_status':             row.get('oc_status'),
            'rera_disclosure':       row.get('rera_disclosure'),
            'hydra_status':          row.get('hydra_status'),
            'project_status':        row.get('construction_status'),  # used for Gate 2 / AQI penalty

            # --- Metro / POI enrichment (graceful if not yet populated) ---
            'nearest_metro_station':  row.get('nearest_metro_station'),
            'metro_stations_count':   row.get('metro_stations_count'),
            'nearest_hospitals':      row.get('nearest_hospitals'),
            'nearest_schools':        row.get('nearest_schools'),
            'nearest_shopping_malls': row.get('nearest_shopping_malls'),
            'hospitals_count':        row.get('hospitals_count'),
            'schools_count':          row.get('schools_count'),
            'shopping_malls_count':   row.get('shopping_malls_count'),
            'supermarkets_count':     row.get('supermarkets_count'),

            # --- Investment ---
            'investment_yield': row.get('investment_yield'),
        }

    # ------------------------------------------------------------------
    # DB fetch helpers
    # ------------------------------------------------------------------

    def _fetch_one(self, where_clause: str, params: tuple) -> dict | None:
        conn = self.get_connection()
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                sql = f"{_PROJECT_SELECT_SQL} WHERE {where_clause} LIMIT 1"
                cur.execute(sql, params)
                row = cur.fetchone()
                return self._normalize_project(dict(row)) if row else None
        finally:
            conn.close()

    def get_project_by_rera(self, rera_number: str) -> dict:
        return self._fetch_one(
            "p.rera_number = %s AND (p.isavailable::text = 'active' OR p.isavailable IS NULL)",
            (rera_number,)
        )

    def get_project_by_name(self, project_name: str) -> dict:
        result = self._fetch_one(
            "LOWER(p.projectname) = LOWER(%s) AND (p.isavailable::text = 'active' OR p.isavailable IS NULL)",
            (project_name,)
        )
        if not result:
            result = self._fetch_one(
                "LOWER(p.projectname) LIKE LOWER(%s) AND (p.isavailable::text = 'active' OR p.isavailable IS NULL)",
                (f"%{project_name}%",)
            )
        return result

    # ------------------------------------------------------------------
    # Score calculation methods (unchanged logic, improved data access)
    # ------------------------------------------------------------------

    def get_commute_score_details(self, project_data: dict, skip_gmaps: bool = False) -> tuple:
        """
        Commute score. Max raw sub-factors sum: 2.1
        Returns (eu_score, inv_score, details_dict).
        """
        lat, lng = None, None
        gps_loc = project_data.get('google_place_location')
        if gps_loc:
            try:
                if isinstance(gps_loc, str):
                    gps_loc = json.loads(gps_loc)
                if isinstance(gps_loc, dict) and 'lat' in gps_loc:
                    lat, lng = float(gps_loc['lat']), float(gps_loc['lng'])
            except:
                pass

        if lat is None:
            lat_val = project_data.get('latitude')
            lng_val = project_data.get('longitude')
            if lat_val and lng_val:
                try:
                    lat, lng = float(lat_val), float(lng_val)
                except:
                    pass

        hubs_coords = {
            'hitec':      (17.4435, 78.3772),
            'financial':  (17.4200, 78.3430),
            'gachibowli': (17.4284, 78.3737)
        }

        hitec_time = financial_time = gachibowli_time = 999.0

        if not skip_gmaps and self.gmaps and lat is not None and lng is not None:
            try:
                now = datetime.now()
                days_ahead = (7 - now.weekday()) % 7 or 7
                next_monday_9am = (now + timedelta(days=days_ahead)).replace(hour=9, minute=0, second=0, microsecond=0)

                matrix = self.gmaps.distance_matrix(
                    [(lat, lng)],
                    ["HITEC City, Hyderabad", "Financial District, Hyderabad", "Raidurg, Hyderabad"],
                    mode="driving",
                    departure_time=next_monday_9am
                )
                if matrix['status'] == 'OK':
                    elements = matrix['rows'][0]['elements']
                    if elements[0]['status'] == 'OK':
                        hitec_time = elements[0].get('duration_in_traffic', elements[0]['duration'])['value'] / 60.0
                    if elements[1]['status'] == 'OK':
                        financial_time = elements[1].get('duration_in_traffic', elements[1]['duration'])['value'] / 60.0
                    if elements[2]['status'] == 'OK':
                        gachibowli_time = elements[2].get('duration_in_traffic', elements[2]['duration'])['value'] / 60.0
            except Exception as e:
                print(f"Google Maps commute lookup failed: {e}. Falling back to Haversine.")

        if lat is not None and lng is not None:
            if hitec_time == 999.0:
                hitec_time = haversine(lat, lng, hubs_coords['hitec'][0], hubs_coords['hitec'][1]) * 2.5
            if financial_time == 999.0:
                financial_time = haversine(lat, lng, hubs_coords['financial'][0], hubs_coords['financial'][1]) * 2.5
            if gachibowli_time == 999.0:
                gachibowli_time = haversine(lat, lng, hubs_coords['gachibowli'][0], hubs_coords['gachibowli'][1]) * 2.5

        pts_hitec      = 0.5 if hitec_time < 25.0 else (0.3 if hitec_time < 45.0 else 0.1)
        pts_financial  = 0.3 if financial_time < 25.0 else (0.15 if financial_time < 45.0 else 0.05)
        pts_gachibowli = 0.3 if gachibowli_time < 25.0 else (0.15 if gachibowli_time < 45.0 else 0.05)

        orr_exits = [
            (17.4233, 78.3475), (17.4128, 78.3370), (17.4042, 78.3168),
            (17.3912, 78.3292), (17.4332, 78.2291), (17.5256, 78.2678),
            (17.2435, 78.4302), (17.6256, 78.4878)
        ]
        nearest_orr_dist = 999.0
        if lat is not None and lng is not None:
            for ec in orr_exits:
                d = haversine(lat, lng, ec[0], ec[1])
                if d < nearest_orr_dist:
                    nearest_orr_dist = d

        pts_orr = 0.3 if nearest_orr_dist <= 8.0 else 0.0
        if lat is None and clean_numeric(project_data.get('connectivity_score')) >= 70:
            pts_orr = 0.2

        metro_dist = 999.0
        metro_field = project_data.get('nearest_metro_station')
        if metro_field:
            try:
                metro_list = json.loads(metro_field) if isinstance(metro_field, str) else metro_field
                if isinstance(metro_list, list) and metro_list:
                    metro_dist = clean_numeric(metro_list[0].get('distance', 999.0))
            except:
                pass
        pts_metro = 0.3 if metro_dist <= 1.0 else (0.15 if metro_dist <= 2.0 else 0.0)

        pts_hospital = 0.0
        hosp_field = project_data.get('nearest_hospitals')
        if hosp_field:
            try:
                hosp_list = json.loads(hosp_field) if isinstance(hosp_field, str) else hosp_field
                if isinstance(hosp_list, list):
                    for h in hosp_list:
                        if (clean_numeric(h.get('rating', 0)) >= 4.0
                                and clean_numeric(h.get('user_ratings_total') or h.get('reviews') or 0) >= 50
                                and clean_numeric(h.get('distance', 999)) <= 5.0):
                            pts_hospital = 0.2
                            break
            except:
                pass
        if pts_hospital == 0.0 and clean_numeric(project_data.get('hospitals_count')) >= 1:
            pts_hospital = 0.15

        pts_school = 0.0
        school_field = project_data.get('nearest_schools')
        if school_field:
            try:
                school_list = json.loads(school_field) if isinstance(school_field, str) else school_field
                if isinstance(school_list, list):
                    for s in school_list:
                        if (clean_numeric(s.get('rating', 0)) >= 4.0
                                and clean_numeric(s.get('user_ratings_total') or s.get('reviews') or 0) >= 30
                                and clean_numeric(s.get('distance', 999)) <= 3.0):
                            pts_school = 0.2
                            break
            except:
                pass
        if pts_school == 0.0 and clean_numeric(project_data.get('schools_count')) >= 1:
            pts_school = 0.15

        pts_grocery = 0.0
        mall_field = project_data.get('nearest_shopping_malls')
        if mall_field:
            try:
                mall_list = json.loads(mall_field) if isinstance(mall_field, str) else mall_field
                if isinstance(mall_list, list):
                    for m in mall_list:
                        if clean_numeric(m.get('distance', 999)) <= 1.5:
                            pts_grocery = 0.1
                            break
            except:
                pass
        if pts_grocery == 0.0 and (
            clean_numeric(project_data.get('shopping_malls_count')) >= 1
            or clean_numeric(project_data.get('supermarkets_count')) >= 1
        ):
            pts_grocery = 0.1

        raw_commute_sum = min(
            pts_hitec + pts_financial + pts_gachibowli + pts_orr + pts_metro + pts_hospital + pts_school + pts_grocery,
            2.1
        )

        eu_score  = round((raw_commute_sum / 2.1) * 2.5, 3)
        inv_score = round((raw_commute_sum / 2.1) * 1.5, 3)

        details = {
            'hitec_time_mins':      round(hitec_time, 1) if hitec_time < 999 else None,
            'financial_time_mins':  round(financial_time, 1) if financial_time < 999 else None,
            'gachibowli_time_mins': round(gachibowli_time, 1) if gachibowli_time < 999 else None,
            'nearest_orr_dist_km':  round(nearest_orr_dist, 1) if nearest_orr_dist < 999 else None,
            'nearest_metro_dist_km': round(metro_dist, 1) if metro_dist < 999 else None,
            'sub_factors': {
                'hitec_pts': pts_hitec, 'financial_pts': pts_financial,
                'gachibowli_pts': pts_gachibowli, 'orr_pts': pts_orr,
                'metro_pts': pts_metro, 'hospital_pts': pts_hospital,
                'school_pts': pts_school, 'grocery_pts': pts_grocery
            },
            'raw_sum': round(raw_commute_sum, 3)
        }
        return eu_score, inv_score, details

    def get_dev_rep_score(self, project_data: dict) -> float:
        builder = str(project_data.get('buildername') or '').lower().strip()

        tier1 = ['my home', 'aparna', 'prestige', 'sobha', 'lodha', 'phoenix', 'brigade', 'godrej',
                 'rajapushpa', 'sumadhura', 'janapriya', 'vamsiram', 'auro', 'ramky']
        tier2 = ['vasavi', 'honer', 'hallmark', 'smr', 'asbl', 'incor', 'candeur', 'greenspace',
                 'muppa', 'casagrand', 'tata']

        base_score = 1.5 if any(t in builder for t in tier1) else (1.0 if any(t in builder for t in tier2) else 0.5)

        completed = clean_numeric(project_data.get('builder_completed_properties') or 0)
        avg_delay = clean_numeric(project_data.get('builder_avg_delay_months') or 0)
        complaints = clean_numeric(project_data.get('builder_complaints_count') or 0)

        bonus = 0.4 if (completed >= 2 and avg_delay <= 6.0) else (0.2 if (completed >= 1 and avg_delay <= 18.0) else 0.0)
        penalty = -0.3 if complaints >= 3 else 0.0

        return round(max(0.0, min(base_score + bonus + penalty, 2.0)), 2)

    def get_price_score(self, project_data: dict) -> float:
        price = clean_numeric(project_data.get('price_per_sft') or 0)
        if price == 0:
            return 0.0

        area = str(project_data.get('areaname') or project_data.get('projectlocation') or '').lower().strip()

        benchmark = 5500.0
        if 'gachibowli' in area:          benchmark = 10500.0
        elif 'madhapur' in area:           benchmark = 10000.0
        elif 'kondapur' in area:           benchmark = 9500.0
        elif 'kokapet' in area or 'neopolis' in area: benchmark = 11200.0
        elif 'financial district' in area: benchmark = 12000.0
        elif 'nanakramguda' in area:       benchmark = 11500.0
        elif 'narsingi' in area:           benchmark = 10500.0
        elif 'raidurg' in area:            benchmark = 11000.0
        elif 'miyapur' in area:            benchmark = 7000.0
        elif 'kukatpally' in area or 'kphb' in area: benchmark = 8500.0
        elif 'nizampet' in area:           benchmark = 6500.0
        elif 'bachupally' in area or 'isnapur' in area: benchmark = 5500.0
        elif 'tellapur' in area:           benchmark = 8000.0
        elif 'kollur' in area or 'osman sagar' in area: benchmark = 6500.0
        elif 'manikonda' in area or 'puppalaguda' in area: benchmark = 7500.0
        elif 'kompally' in area:           benchmark = 6000.0
        elif 'nallagandla' in area or 'serilingampally' in area: benchmark = 8000.0
        elif 'pocharam' in area or 'uppal' in area: benchmark = 5500.0
        elif 'adibatla' in area:           benchmark = 5000.0
        elif 'velimela' in area or 'mokila' in area: benchmark = 5500.0
        elif 'gandipet' in area:           benchmark = 5800.0

        ratio = price / benchmark
        if ratio <= 0.75: return 2.0
        elif ratio <= 0.90: return 1.8
        elif ratio <= 1.05: return 1.5
        elif ratio <= 1.15: return 1.2
        elif ratio <= 1.30: return 1.0
        else: return 0.5

    def get_investment_score_details(self, project_data: dict) -> tuple:
        area = str(project_data.get('areaname') or project_data.get('projectlocation') or '').lower().strip()

        growth_score = 0.2
        if any(x in area for x in ['gachibowli', 'madhapur', 'kondapur', 'hitec city', 'financial district', 'banjara hills', 'jubilee hills']):
            growth_score = 0.5
        elif any(x in area for x in ['kokapet', 'neopolis', 'narsingi', 'nanakramguda', 'tellapur', 'raidurg']):
            growth_score = 0.8
        elif any(x in area for x in ['kollur', 'velimela', 'mokila', 'gandipet', 'patancheru', 'ameenpur']):
            growth_score = 0.6
        elif any(x in area for x in ['bachupally', 'isnapur', 'nizampet', 'kompally', 'alwal', 'medchal', 'pocharam', 'uppal', 'lb nagar', 'adibatla']):
            growth_score = 0.4

        conn_raw = clean_numeric(project_data.get('connectivity_score'))
        conn_score = 0.8 if conn_raw >= 80 else (0.6 if conn_raw >= 60 else (0.4 if conn_raw >= 40 else (0.2 if conn_raw > 0 else 0.0)))

        amen_raw = clean_numeric(project_data.get('amenities_score'))
        amen_score = 0.6 if amen_raw >= 80 else (0.4 if amen_raw >= 60 else (0.2 if amen_raw > 0 else 0.0))

        yield_raw = clean_numeric(project_data.get('investment_yield') or 0)
        yield_score = 0.3 if yield_raw >= 4.5 else (0.2 if yield_raw >= 3.5 else 0.1)

        raw_investment_sum = growth_score + conn_score + amen_score + yield_score
        return round((raw_investment_sum / 2.5) * 1.0, 2), round(raw_investment_sum, 2)

    def get_construction_score(self, project_data: dict) -> float:
        # Combine spec text and the dedicated construction_material column
        material = str(project_data.get('construction_material') or '').lower()
        specs    = str(project_data.get('specifications') or '').lower()
        desc     = str(project_data.get('description') or '').lower()
        amenities = str(project_data.get('amenities') or '').lower()

        # 1. Construction Tech (Max 0.3)
        search_mat = material + ' ' + specs + ' ' + desc
        if 'mivan' in search_mat or 'aluminium' in search_mat or 'aluminum' in search_mat:
            tech_score = 0.3
        elif material != '' or 'rcc' in search_mat or 'conventional' in search_mat or specs.strip():
            tech_score = 0.2
        else:
            tech_score = 0.1

        # 2. Clubhouse (Max 0.3)
        towers = clean_numeric(project_data.get('totalUnits') or 0)
        club_score = 0.0
        clubhouse_match = re.search(r'([0-9,]+)\s*sq\s*ft\s*clubhouse', desc + amenities)
        if clubhouse_match and towers > 0:
            ratio = clean_numeric(clubhouse_match.group(1)) / towers
            club_score = 0.3 if ratio >= 15.0 else (0.2 if ratio >= 8.0 else 0.1)
        elif 'clubhouse' in desc or 'clubhouse' in amenities:
            club_score = 0.2

        # 3. Core Amenities Count (Max 0.4)
        search_text = desc + amenities
        core_count = sum([
            'pool' in search_text or 'swimming' in search_text,
            'gym' in search_text or 'fitness' in search_text,
            'play area' in search_text or 'kids play' in search_text or 'children' in search_text,
            'jogging' in search_text or 'track' in search_text or 'walking' in search_text,
            'security' in search_text or 'cctv' in search_text or 'intercom' in search_text,
        ])
        pts_core = 0.4 if core_count >= 4 else (0.3 if core_count >= 3 else (0.2 if core_count >= 2 else 0.1))

        # 4. Specifications Grade (Max 0.3)
        if any(x in specs for x in ['kohler', 'kone', 'grohe', 'imported', 'marble', 'schindler', 'toto']):
            specs_score = 0.3
        elif specs.strip():
            specs_score = 0.2
        else:
            specs_score = 0.1

        # 5. EV + CCTV + Intercom (Max 0.2)
        ev_count = sum([
            'ev charging' in search_text or 'electric vehicle' in search_text or 'charging station' in search_text,
            'cctv' in search_text or 'camera' in search_text or 'surveillance' in search_text,
            'intercom' in search_text or 'video door' in search_text,
        ])
        pts_extra = 0.2 if ev_count == 3 else (0.1 if ev_count >= 2 else 0.0)

        return round(min(tech_score + club_score + pts_core + specs_score + pts_extra, 1.5), 2)

    def get_living_experience_details(self, project_data: dict) -> tuple:
        community = str(project_data.get('communitytype') or '').lower()
        desc = str(project_data.get('description') or '').lower()

        # 1. Ceiling Height — prefer direct numeric column
        direct_height = clean_numeric(project_data.get('floor_to_ceiling_height') or 0)
        if direct_height >= 9.8:
            height_val = 0.3
        elif direct_height >= 9.0:
            height_val = 0.15
        else:
            # fall back to regex on combined text
            specs = str(project_data.get('specifications') or '').lower()
            height_match = re.search(r'ceiling\s*height\s*(?:of\s*)?([0-9.]+)\s*f', specs + desc)
            if height_match:
                h = clean_numeric(height_match.group(1))
                height_val = 0.3 if h >= 9.8 else (0.15 if h >= 9.0 else 0.0)
            else:
                height_val = 0.15  # default

        # 2. Carpet Area % — prefer direct numeric column
        carpet_pct = clean_numeric(project_data.get('carpet_area_percentage') or 0)
        if carpet_pct >= 70:
            carpet_val = 0.3
        elif carpet_pct >= 60:
            carpet_val = 0.2
        elif carpet_pct > 0:
            carpet_val = 0.1
        else:
            carpet_val = 0.15  # default (most Hyd gated communities ~65-70%)

        # 3. Ground Vehicle Movement — prefer direct column
        gvm = str(project_data.get('ground_vehicle_movement') or '').lower()
        if gvm:
            if 'podium' in gvm or 'traffic free' in gvm or 'no vehicle' in gvm:
                vehicle_val = 0.3
            elif 'stilt' in gvm or 'gated' in gvm:
                vehicle_val = 0.2
            else:
                vehicle_val = 0.15
        else:
            if 'podium' in desc or 'traffic free' in desc or 'podium parking' in desc:
                vehicle_val = 0.3
            elif 'gated' in community:
                vehicle_val = 0.2
            else:
                vehicle_val = 0.15

        # 4. Open Space % — prefer direct numeric column
        open_pct = clean_numeric(project_data.get('open_space') or 0)
        if open_pct >= 70:
            open_space_val = 0.3
        elif open_pct >= 50:
            open_space_val = 0.15
        elif open_pct > 0:
            open_space_val = 0.1
        else:
            match = re.search(r'(\d+)%\s*open', desc)
            if match:
                pct = clean_numeric(match.group(1))
                open_space_val = 0.3 if pct >= 70 else (0.15 if pct >= 50 else 0.0)
            elif 'gated' in community:
                open_space_val = 0.15
            else:
                open_space_val = 0.0

        # 5. Density
        units = clean_numeric(project_data.get('totalUnits') or 0)
        area  = clean_numeric(project_data.get('projectArea') or 0)  # acres
        if units > 0 and area > 0:
            density = units / area
            density_val = 0.3 if density < 40 else (0.15 if density < 80 else 0.0)
        else:
            density_val = 0.15 if 'gated' in community else 0.0

        raw_sum   = height_val + carpet_val + vehicle_val + open_space_val + density_val
        eu_score  = round(min(raw_sum, 1.5), 2)
        inv_score = round((raw_sum / 1.5) * 1.0, 2)
        return eu_score, inv_score

    def get_feedback_score(self, project_data: dict) -> float:
        rating_raw  = project_data.get('google_place_rating')
        reviews_raw = project_data.get('google_place_user_ratings_total')

        rating  = clean_numeric(rating_raw) if rating_raw is not None else None
        reviews = clean_numeric(reviews_raw) if reviews_raw is not None else 0.0

        if not rating:
            return 0.3

        google_pts = 0.5 if (rating >= 4.5 and reviews >= 50) else (0.4 if (rating >= 4.0 and reviews >= 20) else 0.3 if rating >= 3.5 else 0.1)
        if reviews == 0:
            google_pts = round((rating / 5.0) * 0.5, 2)

        total = google_pts + 0.2 + 0.15  # MagicBricks + RELAI expert (fixed defaults)
        fallback = (rating / 5.0) * 1.0
        if abs(fallback - total) > 0.2:
            return round(fallback, 2)
        return round(min(total, 1.0), 2)

    def get_regulatory_score_details(self, project_data: dict) -> tuple:
        verified  = str(project_data.get('verified') or '').lower() == 'true'
        has_bpass = bool(project_data.get('bpass_number'))

        if verified or has_bpass:
            reg_val = 1.0
        else:
            sum_reg  = 0.0
            qrp      = project_data.get('rera_qrp_compliance')
            complaints = clean_numeric(project_data.get('rera_complaints_count') or 0)
            oc       = project_data.get('oc_status')
            disclosure = project_data.get('rera_disclosure')
            if qrp and str(qrp).lower() == 'true': sum_reg += 0.3
            if complaints == 0:                     sum_reg += 0.2
            if oc and str(oc).lower() == 'true':   sum_reg += 0.3
            if disclosure and str(disclosure).lower() == 'true': sum_reg += 0.2
            reg_val = sum_reg if sum_reg > 0 else 0.5

        return round(reg_val, 2), round(reg_val * 0.5, 2)

    def get_metro_score_details(self, project_data: dict) -> tuple:
        metro_count = clean_numeric(project_data.get('metro_stations_count') or 0)
        metro_dist  = 999.0
        metro_field = project_data.get('nearest_metro_station')
        if metro_field:
            try:
                ml = json.loads(metro_field) if isinstance(metro_field, str) else metro_field
                if isinstance(ml, list) and ml:
                    metro_dist = clean_numeric(ml[0].get('distance', 999.0))
            except:
                pass

        area = str(project_data.get('areaname') or '').lower()
        phase2_match = any(x in area for x in [
            'kokapet', 'neopolis', 'raidurg', 'miyapur', 'patancheru',
            'lb nagar', 'gachibowli', 'nanakramguda', 'tellapur', 'kollur'
        ])

        raw_metro = 0.3 if (metro_count >= 3 or metro_dist <= 1.0) else (0.15 if (metro_count >= 1 or metro_dist <= 2.0) else 0.2)
        if phase2_match:
            raw_metro += 0.2

        return round(min(raw_metro, 0.5), 2), round(min(raw_metro * 2.0, 1.0), 2)

    def get_aqi_score(self, project_data: dict) -> float:
        aqi_raw = project_data.get('aqi_index')
        if aqi_raw is None:
            return 0.25

        aqi = clean_numeric(aqi_raw)
        score = 0.5 if aqi <= 50 else (0.35 if aqi <= 100 else (0.2 if aqi <= 150 else 0.1))

        status = str(project_data.get('construction_status') or project_data.get('project_status') or '').lower()
        if 'construction' in status or 'progress' in status:
            score = max(0.1, score - 0.1)

        return round(score, 2)

    def get_water_score(self, project_data: dict) -> float:
        water_raw = project_data.get('water_score')
        if water_raw is not None:
            score = clean_numeric(water_raw)
            if score > 10.0:
                score = score / 10.0
            return round((score / 10.0) * 0.5, 3)

        community = str(project_data.get('communitytype') or '').lower()
        return 0.375 if 'gated' in community else 0.2

    # ------------------------------------------------------------------
    # Main scoring engine
    # ------------------------------------------------------------------

    def calculate_scores_for_project(self, project_data: dict, skip_gmaps: bool = False):
        """
        Main V2.0 GRID Score calculation engine.
        Returns (breakdown_dict, gate1, gate2, gate3).
        """
        # Hard Gate 1: HYDRA buffer
        gate1 = {"status": "PASS", "warning": "GREEN", "message": "Clear of lake buffer zones"}
        if str(project_data.get('hydra_status') or 'pass').lower() == 'fail':
            gate1 = {"status": "FAIL", "warning": "RED",
                     "message": "This project may be in or near a HYDRA-notified lake buffer zone. RELAI strongly advises independent legal due diligence before proceeding."}

        # Hard Gate 2: Active TS-RERA
        gate2 = {"status": "PASS", "warning": "GREEN", "message": "RERA Registration Active"}
        proj_status = str(project_data.get('project_status') or project_data.get('rera_status') or '').lower()
        if any(x in proj_status for x in ['inactive', 'expired', 'suspended', 'revoked', 'cancelled', 'unregistered']):
            gate2 = {"status": "FAIL", "warning": "RED",
                     "message": "This project does not have an active TS-RERA registration. Buying an unregistered project is illegal under RERA Section 3."}

        # Hard Gate 3: Statutory approvals (warning only)
        gate3 = {"status": "PASS", "warning": "GREEN", "message": "Approvals verified"}
        if not (str(project_data.get('verified') or '').lower() == 'true' or project_data.get('bpass_number')):
            gate3 = {"status": "FAIL", "warning": "ORANGE",
                     "message": "RELAI has not been able to verify statutory approvals. Proceed only after independent verification."}

        # Run all 11 sub-factors
        commute_eu,  commute_inv,  commute_details = self.get_commute_score_details(project_data, skip_gmaps)
        dev_rep      = self.get_dev_rep_score(project_data)
        price        = self.get_price_score(project_data)
        inv_eu,  inv_inv = self.get_investment_score_details(project_data)
        construction = self.get_construction_score(project_data)
        living_eu,  living_inv = self.get_living_experience_details(project_data)
        feedback     = self.get_feedback_score(project_data)
        reg_eu,  reg_inv = self.get_regulatory_score_details(project_data)
        metro_eu,  metro_inv = self.get_metro_score_details(project_data)
        aqi          = self.get_aqi_score(project_data)
        water        = self.get_water_score(project_data)

        components = {
            'commute': commute_eu, 'dev_rep': dev_rep, 'price': price,
            'construction': construction, 'living_exp': living_eu, 'regulatory': reg_eu,
            'feedback': feedback, 'investment': inv_eu, 'metro': metro_eu, 'aqi': aqi, 'water': water
        }
        components_inv = {
            'commute': commute_inv, 'dev_rep': dev_rep, 'price': price,
            'construction': construction, 'living_exp': living_inv, 'regulatory': reg_inv,
            'feedback': feedback, 'investment': inv_inv, 'metro': metro_inv, 'aqi': aqi, 'water': water
        }

        raw_eu_sum  = sum(components.values())
        raw_inv_sum = sum(components_inv.values())

        eu_score  = round(min((raw_eu_sum  / 12.5) * 10.0, 10.0), 1)
        inv_score = round(min((raw_inv_sum / 12.5) * 10.0, 10.0), 1)

        breakdown = {
            "eu_score":        eu_score,
            "inv_score":       inv_score,
            "components":      components,
            "components_inv":  components_inv,
            "commute_details": commute_details,
            "version":         "2.2-NewProd",
            "gates": {"Gate1": gate1, "Gate2": gate2, "Gate3": gate3}
        }
        return breakdown, gate1, gate2, gate3

    # ------------------------------------------------------------------
    # DB write-back
    # ------------------------------------------------------------------

    def update_project_in_db(self, rera_number: str, skip_gmaps: bool = False):
        project = self.get_project_by_rera(rera_number)
        if not project:
            print(f"Project with RERA {rera_number} not found.")
            return None

        breakdown, g1, g2, g3 = self.calculate_scores_for_project(project, skip_gmaps)
        main_score = breakdown['eu_score'] if g1['status'] != 'FAIL' and g2['status'] != 'FAIL' else None

        conn = self.get_connection()
        try:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE projects
                    SET "GRID_Score"           = %s,
                        "GRID_Score_Breakdown" = %s,
                        updatedat              = %s
                    WHERE rera_number = %s
                    """,
                    (main_score, Json(breakdown), datetime.now().isoformat(), rera_number)
                )
            conn.commit()
            print(f"Updated GRID Score for {rera_number}: EU={main_score}")
            return breakdown
        finally:
            conn.close()

    # ------------------------------------------------------------------
    # Bulk processing
    # ------------------------------------------------------------------

    def process_all_projects(self, max_projects=None):
        print("Fetching active project RERA numbers from new prod...")
        conn = self.get_connection()
        all_projects = []
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    """
                    SELECT p.rera_number
                    FROM projects p
                    WHERE (p.isavailable::text = 'active' OR p.isavailable IS NULL)
                      AND p.rera_number IS NOT NULL
                    ORDER BY p.project_id ASC
                    """
                )
                all_projects = [dict(r) for r in cur.fetchall()]
        finally:
            conn.close()

        if max_projects:
            all_projects = all_projects[:max_projects]

        total = len(all_projects)
        print(f"Found {total} projects to process.")

        import time
        successful = failed = 0
        for i, proj in enumerate(all_projects):
            rera = proj.get('rera_number')
            if not rera:
                continue
            print(f"[{i+1}/{total}] {rera}...")
            try:
                self.update_project_in_db(rera, skip_gmaps=True)
                successful += 1
            except Exception as e:
                print(f"  FAILED {rera}: {e}")
                failed += 1
            time.sleep(0.01)

        print(f"\n--- BULK UPDATE COMPLETE ---")
        print(f"Successful: {successful}  |  Failed: {failed}")


if __name__ == "__main__":
    calc = SupabaseGRIDScoreCalculatorV2()
    import sys
    if len(sys.argv) > 1:
        if sys.argv[1] == "--bulk":
            calc.process_all_projects()
        elif sys.argv[1] == "--test":
            calc.process_all_projects(max_projects=10)
        else:
            # Single RERA supplied as argument
            result = calc.update_project_in_db(sys.argv[1], skip_gmaps=True)
            if result:
                print(json.dumps(result, indent=2))
    else:
        # Default test: first active project
        p = calc.get_project_by_name("Ramky One Orbit")
        if p:
            print(f"Testing on: {p['projectname']}")
            bd, g1, g2, g3 = calc.calculate_scores_for_project(p, skip_gmaps=True)
            print(json.dumps(bd, indent=2))
        else:
            print("Test project not found.")
