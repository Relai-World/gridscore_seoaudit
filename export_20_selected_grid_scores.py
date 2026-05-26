import os
import pandas as pd
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

load_dotenv()

DB_URL = os.getenv('DATABASE_URL')
if not DB_URL:
    raise EnvironmentError('DATABASE_URL not found in environment')

# Columns directly used in the V2 GRID score calculation (including gates and score outputs)
SELECT_COLUMNS = [
    'rera_number',
    'projectname',
    'buildername',
    'areaname',
    'projectlocation',
    'price_per_sft',
    'price_per_sqft',
    'connectivity_score',
    'amenities_score',
    'google_place_location',
    'latitude',
    'longitude',
    'nearest_hospitals',
    'hospitals_count',
    'nearest_shopping_malls',
    'shopping_malls_count',
    'nearest_schools',
    'schools_count',
    'nearest_metro_station',
    'metro_stations_count',
    'builder_completed_properties',
    'builder_completed_projects',
    'builder_avg_delay_months',
    'builder_avg_delay',
    'builder_complaints_count',
    'builder_complaints',
    'specifications',
    'description',
    'amenities',
    'external_amenities',
    'totalUnits',
    'total_number_of_units',
    'projectArea',
    'total_land_area',
    'hydra_status',
    'project_status',
    'verified',
    'bpass_number',
    'GRID_Score',
    'GRID_Score_Breakdown'
]

def fetch_projects(limit=20):
    conn = psycopg2.connect(DB_URL)
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            columns_sql = ', '.join(SELECT_COLUMNS)
            cur.execute(
                f"SELECT {columns_sql} FROM unified_data_DataType_Raghu WHERE city = %s ORDER BY id ASC LIMIT %s",
                ('Hyderabad', limit)
            )
            rows = cur.fetchall()
            return rows
    finally:
        conn.close()

def export_to_excel(projects, output_path='grid_scores_20_selected.xlsx'):
    df = pd.DataFrame(projects)
    df.to_excel(output_path, index=False)
    print(f'Excel file written to {output_path}')

if __name__ == "__main__":
    projects = fetch_projects()
    export_to_excel(projects)
