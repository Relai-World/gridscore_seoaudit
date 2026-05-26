# run_grid_calculation.py
import json
from server.grid_score_calculator import MongoGRIDScoreCalculator

def main():
    calculator = MongoGRIDScoreCalculator()
    results = calculator.calculate_all_grid_scores(limit=20)
    print(json.dumps(results, indent=2))

if __name__ == "__main__":
    main()
