import os
from server.grid_score_v2_sql_calculator import SupabaseGRIDScoreCalculatorV2

def main():
    calculator = SupabaseGRIDScoreCalculatorV2()
    conn = calculator.get_connection()
    try:
        with conn.cursor() as cur:
            # Fetch first 20 projects (ordered by id)
            cur.execute("SELECT rera_number FROM unified_data_DataType_Raghu WHERE city = 'Hyderabad' ORDER BY id ASC LIMIT %s", (20,))
            rows = cur.fetchall()
            for row in rows:
                rera = row[0]
                if rera:
                    print(f"Updating GRID score for RERA {rera}")
                    try:
                        calculator.update_project_in_db(rera, skip_gmaps=True)
                    except Exception as e:
                        print(f"Error updating {rera}: {e}")
    finally:
        conn.close()

if __name__ == "__main__":
    main()
