import os
import pandas as pd
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

load_dotenv()

DB_URL = os.getenv('DATABASE_URL')
if not DB_URL:
    raise EnvironmentError('DATABASE_URL not found in environment')

# Paths to the original CSV files (provided by the user)
SAMPLE_CSV = r"d:/relai-world/gridscore_seoaudit/GRID_Evaluation_Sample_Projects.csv"
FRAMEWORK_CSV = r"d:/relai-world/gridscore_seoaudit/GRID_Evaluation_Framework.csv"

# Columns we need to fetch from Supabase to get the latest GRID scores
FETCH_COLUMNS = [
    'rera_number',
    'grid_score',
    'grid_score_breakdown'
]

def fetch_latest_scores(limit=1000):
    conn = psycopg2.connect(DB_URL)
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            columns_sql = ', '.join(FETCH_COLUMNS)
            cur.execute(
                f"SELECT {columns_sql} FROM unified_data_DataType_Raghu WHERE city = %s",
                ('Hyderabad',)
            )
            rows = cur.fetchall()
            return pd.DataFrame(rows)
    finally:
        conn.close()

def update_excel():
    # Load the original sample projects CSV
    sample_df = pd.read_csv(SAMPLE_CSV)
    # Normalize column names to simplify merging
    sample_df.columns = [c.strip() for c in sample_df.columns]
    # The RERA column in the CSV appears as "RERA Number"
    rera_col = 'RERA Number'
    if rera_col not in sample_df.columns:
        # fallback to lower case check
        for col in sample_df.columns:
            if col.lower().replace(' ', '') == 'rera number'.replace(' ', ''):
                rera_col = col
                break
    # Fetch latest scores from Supabase
    scores_df = fetch_latest_scores()
    # Ensure matching column name
    scores_df.rename(columns={'rera_number': rera_col}, inplace=True)
    # Merge – left join to keep all original rows, fill missing scores with original values
    merged = pd.merge(sample_df, scores_df[[rera_col, 'grid_score']], on=rera_col, how='left', suffixes=('','_new'))
    # Update the "Final GRID Score" column if new score exists
    final_score_col = 'Final GRID Score'
    if final_score_col not in merged.columns:
        # try alternative naming
        for col in merged.columns:
            if col.lower().replace(' ', '') == 'final grid score'.replace(' ', ''):
                final_score_col = col
                break
    # Replace NaN new scores with old values
    merged[final_score_col] = merged['grid_score'].combine_first(merged[final_score_col])
    # Drop the temporary new column
    merged.drop(columns=['grid_score'], inplace=True)
    # Write to a new Excel file
    output_path = r"d:/relai-world/gridscore_seoaudit/GRID_Evaluation_Sample_Projects_Updated.xlsx"
    merged.to_excel(output_path, index=False)
    print(f"Updated Excel written to {output_path}")

if __name__ == "__main__":
    update_excel()
