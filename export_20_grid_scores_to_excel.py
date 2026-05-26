import os
import pandas as pd
import psycopg2
from psycopg2.extras import RealDictCursor

# Load environment variables (DATABASE_URL should be set in .env)
from dotenv import load_dotenv
load_dotenv()

DB_URL = os.getenv('DATABASE_URL')
if not DB_URL:
    raise EnvironmentError('DATABASE_URL not found in environment')

def fetch_projects(limit=20):
    conn = psycopg2.connect(DB_URL)
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(
                "SELECT * FROM unified_data_DataType_Raghu WHERE city = %s ORDER BY id ASC LIMIT %s",
                ('Hyderabad', limit)
            )
            rows = cur.fetchall()
            return rows
    finally:
        conn.close()

def export_to_excel(projects, output_path='grid_scores_20.xlsx'):
    # Convert list of dicts to DataFrame
    df = pd.DataFrame(projects)
    # Ensure proper ordering of columns – place GRID_Score and breakdown near the end
    # If they are stored as JSON strings, keep as is.
    df.to_excel(output_path, index=False)
    print(f'Excel file written to {output_path}')

if __name__ == "__main__":
    projects = fetch_projects()
    export_to_excel(projects)
