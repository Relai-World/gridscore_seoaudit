import sys
import os
import json

# Ensure 'server' directory is in the path
sys.path.append(os.path.join(os.path.dirname(__file__), 'server'))

from grid_score_v2_sql_calculator import SupabaseGRIDScoreCalculatorV2

def run_scenarios():
    calc = SupabaseGRIDScoreCalculatorV2()
    
    # Base mock project data mimicking a standard high-quality Gated Community in Hyderabad
    base_data = {
        "projectname": "Ramky One Orbit",
        "buildername": "Ramky",
        "rera_number": "P02400005064",
        "connectivity_score": 85,
        "amenities_score": 80,
        "verified": "true",
        "bpass_number": "BP-12345",
        "project_status": "Approved / Active",
        "hydra_status": "pass",
        "latitude": 17.4485,
        "longitude": 78.3572,
        "areaname": "Kokapet",
        "price_per_sft": 8500,
        "builder_completed_properties": 5,
        "builder_avg_delay_months": 3,
        "builder_complaints_count": 0,
        "totalUnits": 500,
        "projectArea": 5.0,
        "google_place_rating": 4.5,
        "google_place_user_ratings_total": 120,
        "communitytype": "Gated Community",
        "description": "Premium gated community with a 15,000 sq ft clubhouse, swimming pool, gym, kids play area, and jogging track. Features EV charging and CCTV surveillance.",
        "specifications": "Imported marble flooring, Kohler sanitary fittings, Otis lifts.",
        "amenities": "clubhouse, swimming pool, gym, play area, security, power backup, parking",
        "aqi_index": 45,
        "water_score": 8.5
    }

    print("=== Scenario 1: Normal Project (All Gates Pass) ===")
    breakdown1, g1, g2, g3 = calc.calculate_scores_for_project(base_data, skip_gmaps=True)
    print(f"EU Score: {breakdown1['eu_score']}/10.0, INV Score: {breakdown1['inv_score']}/10.0")
    print(f"Gate 1: {g1['status']} ({g1['warning']})")
    print(f"Gate 2: {g2['status']} ({g2['warning']})")
    print(f"Gate 3: {g3['status']} ({g3['warning']})")
    print("Components Breakdown (End-User):")
    print(json.dumps(breakdown1['components'], indent=2))
    print()

    print("=== Scenario 2: HYDRA Fail (Red Warning, Main Score Hidden) ===")
    data2 = base_data.copy()
    data2['hydra_status'] = 'fail'
    breakdown2, g1, g2, g3 = calc.calculate_scores_for_project(data2, skip_gmaps=True)
    main_score2 = breakdown2['eu_score']
    if g1['status'] == "FAIL" or g2['status'] == "FAIL":
        main_score2 = None
    print(f"GRID_Score displayed to user: {main_score2}")
    print(f"Gate 1 warning: {g1['warning']}")
    print(f"Gate 1 message: {g1['message']}")
    print(f"EU calculated score: {breakdown2['eu_score']}, INV calculated score: {breakdown2['inv_score']}\n")

    print("=== Scenario 3: RERA Inactive (Red Warning, Main Score Hidden) ===")
    data3 = base_data.copy()
    data3['project_status'] = 'suspended'
    breakdown3, g1, g2, g3 = calc.calculate_scores_for_project(data3, skip_gmaps=True)
    main_score3 = breakdown3['eu_score']
    if g1['status'] == "FAIL" or g2['status'] == "FAIL":
        main_score3 = None
    print(f"GRID_Score displayed to user: {main_score3}")
    print(f"Gate 2 warning: {g2['warning']}")
    print(f"Gate 2 message: {g2['message']}\n")

    print("=== Scenario 4: Statutory Warning (Orange Warning, Scores Shown) ===")
    data4 = base_data.copy()
    data4['verified'] = 'false'
    data4['bpass_number'] = None
    breakdown4, g1, g2, g3 = calc.calculate_scores_for_project(data4, skip_gmaps=True)
    main_score4 = breakdown4['eu_score']
    if g1['status'] == "FAIL" or g2['status'] == "FAIL":
        main_score4 = None
    print(f"GRID_Score displayed to user: {main_score4}")
    print(f"Gate 3 warning: {g3['warning']}")
    print(f"Gate 3 message: {g3['message']}")
    print(f"EU calculated score: {breakdown4['eu_score']}, INV calculated score: {breakdown4['inv_score']}\n")

if __name__ == "__main__":
    run_scenarios()
