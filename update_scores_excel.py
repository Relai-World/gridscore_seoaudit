import os
import pandas as pd
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

load_dotenv()

DB_URL = os.getenv('DATABASE_URL')
if not DB_URL:
    raise EnvironmentError('DATABASE_URL not found in environment')

# Paths to the CSV files
SAMPLE_CSV = r"d:/relai-world/gridscore_seoaudit/GRID_Evaluation_Sample_Projects.csv"
FRAMEWORK_CSV = r"d:/relai-world/gridscore_seoaudit/GRID_Evaluation_Framework.csv"

# Columns to fetch from Supabase (RERA and latest scores)
FETCH_COLUMNS = ['rera_number', 'grid_score']

def fetch_latest_scores():
    conn = psycopg2.connect(DB_URL)
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cols = ', '.join(FETCH_COLUMNS)
            cur.execute(f"SELECT {cols} FROM unified_data_DataType_Raghu WHERE city = %s", ('Hyderabad',))
            rows = cur.fetchall()
            df = pd.DataFrame(rows)
            return df
    finally:
        conn.close()

def load_sample_csv():
    # The first three lines are descriptive text; skip them
    df = pd.read_csv(SAMPLE_CSV, skiprows=3)
    # Strip whitespace from column names
    df.columns = [c.strip() for c in df.columns]
    return df

def update_scores(sample_df, scores_df):
    # Ensure matching column names
    if 'RERA Number' not in sample_df.columns:
        raise KeyError('RERA Number column not found in sample CSV')
    scores_df = scores_df.rename(columns={'rera_number': 'RERA Number'})
    # Merge left to keep all sample rows
    merged = pd.merge(sample_df, scores_df[['RERA Number', 'grid_score']], on='RERA Number', how='left')
    # Update the "Final GRID Score" column if a new score exists
    final_col = 'Final GRID Score'
    if final_col not in merged.columns:
        raise KeyError('Final GRID Score column not found in sample CSV')
    merged[final_col] = merged['grid_score'].combine_first(merged[final_col])
    merged.drop(columns=['grid_score'], inplace=True)
    return merged

def export_to_excel(updated_df, output_path='d:/relai-world/gridscore_seoaudit/GRID_Evaluation_Sample_Projects_Updated.xlsx'):
    updated_df.to_excel(output_path, index=False)
    print(f'Updated Excel written to {output_path}')

if __name__ == "__main__":
    sample_df = load_sample_csv()
    scores_df = fetch_latest_scores()
    updated_df = update_scores(sample_df, scores_df)
    export_to_excel(updated_df)
