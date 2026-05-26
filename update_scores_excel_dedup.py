import os
import pandas as pd
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

load_dotenv()

DB_URL = os.getenv('DATABASE_URL')
if not DB_URL:
    raise EnvironmentError('DATABASE_URL not found in .env')

# Paths
SAMPLE_CSV = r"d:/relai-world/gridscore_seoaudit/GRID_Evaluation_Sample_Projects.csv"

# ----------------------------------------------------------------------
# 1️⃣ Load the original CSV (skip the first 3 header/description lines)
# ----------------------------------------------------------------------
def load_sample_csv() -> pd.DataFrame:
    # The file’s first three lines are explanatory text, not data.
    df = pd.read_csv(SAMPLE_CSV, skiprows=3)
    df.columns = [c.strip() for c in df.columns]
    return df

# ----------------------------------------------------------------------
# 2️⃣ Pull **unique** RERA + latest GRID score from Supabase
# ----------------------------------------------------------------------
def fetch_latest_scores() -> pd.DataFrame:
    """Return one row per RERA (the most recent `id`)."""
    conn = psycopg2.connect(DB_URL)
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(
                """
                SELECT DISTINCT ON (rera_number) 
                       rera_number,
                       grid_score
                FROM unified_data_DataType_Raghu
                WHERE city = %s
                ORDER BY rera_number, id DESC;
                """,
                ('Hyderabad',)
            )
            rows = cur.fetchall()
            return pd.DataFrame(rows)
    finally:
        conn.close()

# ----------------------------------------------------------------------
# 3️⃣ Merge the CSV with the unique scores
# ----------------------------------------------------------------------
def merge_scores(sample_df: pd.DataFrame, scores_df: pd.DataFrame) -> pd.DataFrame:
    if 'RERA Number' not in sample_df.columns:
        raise KeyError('RERA Number column missing in the CSV')
    scores_df = scores_df.rename(columns={'rera_number': 'RERA Number'})
    merged = pd.merge(
        sample_df,
        scores_df[['RERA Number', 'grid_score']],
        on='RERA Number',
        how='left'
    )
    final_col = 'Final GRID Score'
    if final_col not in merged.columns:
        raise KeyError('Final GRID Score column missing in the CSV')
    merged[final_col] = merged['grid_score'].combine_first(merged[final_col])
    merged.drop(columns=['grid_score'], inplace=True)
    return merged

# ----------------------------------------------------------------------
# 4️⃣ Export to Excel
# ----------------------------------------------------------------------
def export_to_excel(df: pd.DataFrame, out_path: str = r"d:/relai-world/gridscore_seoaudit/GRID_Evaluation_Sample_Projects_Updated_NoDupes.xlsx"):
    df.to_excel(out_path, index=False)
    print(f"✅ Updated Excel written to {out_path}")

if __name__ == "__main__":
    sample_df = load_sample_csv()
    scores_df = fetch_latest_scores()
    updated_df = merge_scores(sample_df, scores_df)
    export_to_excel(updated_df)
