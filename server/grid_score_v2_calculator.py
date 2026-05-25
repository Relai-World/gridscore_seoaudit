import pymongo
import pandas as pd
import numpy as np
from typing import Dict, Optional, Tuple, List
import logging
import os
from dotenv import load_dotenv
import requests

load_dotenv()

class MongoGRIDScoreCalculatorV2:
    """
    GRID Score Calculator V2.0
    Implements Dual-Mode Scoring (End-User vs Investor) and Hard Gates.
    """
    
    def __init__(self, mongo_uri: str = None, db_name: str = "Relai", collection_name: str = "properties"):
        self.mongo_uri = mongo_uri or os.getenv('MONGODB_URI')
        self.google_api_key = os.getenv('GOOGLE_API_KEY')
        self.db_name = db_name
        self.collection_name = collection_name
        self.client = None
        self.db = None
        self.collection = None
        
        # V2.0 Components and Max Raw Points
        self.max_raw_points = 12.5
        
        # End-User Weights (v2.0)
        self.weights_eu = {
            'commute': 2.5,
            'dev_rep': 2.0,
            'price': 2.0,
            'construction': 1.5,
            'living_exp': 1.5,
            'regulatory': 1.0,
            'feedback': 1.0,
            'investment': 1.0,
            'metro': 0.5,
            'aqi': 0.5,
            'water': 0.5
        }
        
        # Investor Weights (v2.0)
        self.weights_inv = {
            'investment': 2.5,
            'dev_rep': 2.0,
            'price': 2.0,
            'commute': 1.5,
            'construction': 1.5,
            'metro': 1.0,
            'feedback': 1.0,
            'living_exp': 1.0,
            'regulatory': 0.5,
            'aqi': 0.5,
            'water': 0.5
        }

    def connect(self):
        if not self.client:
            self.client = pymongo.MongoClient(self.mongo_uri)
            self.db = self.client[self.db_name]
            self.collection = self.db[self.collection_name]
        return self.collection

    def check_hard_gates(self, property_data: Dict) -> Dict:
        """
        Check mandatory safety gates.
        Returns a dict with 'passed', 'fail_reason', and 'warning_level'.
        """
        # Gate 1: HYDRA / FTL (Mock logic: check for a 'hydra_fail' field or area name)
        hydra_status = property_data.get('hydra_status', 'pass').lower()
        if hydra_status == 'fail':
            return {
                'passed': False, 
                'fail_reason': 'Gate 1 Fail: Project may be in or near a HYDRA-notified lake buffer zone.',
                'warning_level': 'RED'
            }
            
        # Gate 2: TS-RERA Status
        rera_status = property_data.get('rera_status', 'active').lower()
        if rera_status != 'active':
            return {
                'passed': False,
                'fail_reason': 'Gate 2 Fail: Project does not have an active TS-RERA registration.',
                'warning_level': 'RED'
            }
            
        # Gate 3: Statutory Permits
        statutory_status = property_data.get('statutory_status', 'pass').lower()
        if statutory_status == 'fail':
            return {
                'passed': True, # Gate 3 doesn't hide score, just warns
                'fail_reason': 'Gate 3 Warning: Statutory approvals not verified.',
                'warning_level': 'ORANGE'
            }
            
        return {'passed': True, 'fail_reason': None, 'warning_level': 'GREEN'}

    def calculate_commute_score(self, property_data: Dict) -> float:
        # v2.0: Higher weight (2.5), uses multi-hub
        # Placeholder for now: uses existing connectivity score normalized to 2.5
        score = property_data.get('connectivity_score', 0) / 100.0 * 2.5
        return min(score, 2.5)

    def calculate_regulatory_safety(self, property_data: Dict) -> float:
        # v2.0 NEW: Max 1.0 (EU) / 0.5 (INV)
        # Based on RERA QRP updates and GHMC/HMDA approval verification
        if property_data.get('statutory_status') == 'pass':
            return 1.0
        return 0.5

    def calculate_metro_infra(self, property_data: Dict) -> float:
        # v2.0 NEW: Max 0.5 (EU) / 1.0 (INV)
        # Based on proximity to Metro stations
        metro_dist = property_data.get('nearest_metro_dist', 999)
        if metro_dist <= 2.0:
            return 1.0
        elif metro_dist <= 5.0:
            return 0.5
        return 0.2

    def calculate_developer_reputation(self, property_data: Dict) -> float:
        # v2.0 Hyd-specific tiers
        builder = property_data.get('BuilderName', '').lower()
        tier1 = ['my home', 'aparna', 'prestige', 'sobha', 'lodha', 'phoenix', 'brigade', 'godrej', 'rajapushpa']
        if any(t in builder for t in tier1):
            return 2.0
        return 1.0

    def calculate_v2_scores(self, property_data: Dict) -> Dict:
        """
        Main calculation engine for v2.0
        """
        # 1. Check Gates
        gate_result = self.check_hard_gates(property_data)
        if not gate_result['passed']:
            return {
                'status': 'FAILED_GATES',
                'fail_reason': gate_result['fail_reason'],
                'warning_level': gate_result['warning_level'],
                'eu_score': None,
                'inv_score': None
            }

        # 2. Calculate individual components (Simplified for test)
        components = {
            'commute': self.calculate_commute_score(property_data),
            'dev_rep': self.calculate_developer_reputation(property_data),
            'price': property_data.get('price_score_raw', 1.5), # fallback
            'construction': property_data.get('construction_score_raw', 1.2), # variable now
            'living_exp': property_data.get('living_exp_score_raw', 0.8),
            'regulatory': self.calculate_regulatory_safety(property_data),
            'feedback': property_data.get('feedback_score_raw', 0.8),
            'investment': property_data.get('investment_score_raw', 1.5),
            'metro': self.calculate_metro_infra(property_data),
            'aqi': 0.4 if 'gachibowli' in property_data.get('AreaName', '').lower() else 0.2,
            'water': 0.4 if 'gachibowli' in property_data.get('AreaName', '').lower() else 0.2
        }

        # 3. Apply Persona Weights
        raw_eu = sum(components[k] * (self.weights_eu[k] / self.weights_eu[k]) for k in components) 
        # Wait, the formula is sum of (component_value), but weights are already the max points.
        # So we should use weighted sum.
        
        # Correction: The document gives EU_GRID formula as:
        # (commute*2.5 + dev_rep*2.0 ...) / 12.5 * 10
        # This implies component scores are normalized to 1.0 then multiplied by weight.
        
        raw_eu_sum = 0
        for k, weight in self.weights_eu.items():
            # Assume components[k] is a score from 0 to 1
            # But my methods return raw points. Let's adjust to 0-1 range.
            max_val = max(self.weights_eu[k], self.weights_inv[k])
            comp_norm = components[k] / max_val if max_val > 0 else 0
            raw_eu_sum += comp_norm * weight
            
        raw_inv_sum = 0
        for k, weight in self.weights_inv.items():
            max_val = max(self.weights_eu[k], self.weights_inv[k])
            comp_norm = components[k] / max_val if max_val > 0 else 0
            raw_inv_sum += comp_norm * weight

        eu_score = round((raw_eu_sum / 12.5) * 10, 1)
        inv_score = round((raw_inv_sum / 12.5) * 10, 1)

        return {
            'status': 'SUCCESS',
            'fail_reason': gate_result.get('fail_reason'),
            'warning_level': gate_result['warning_level'],
            'eu_score': eu_score,
            'inv_score': inv_score,
            'breakdown': components
        }

def test_v2():
    calc = MongoGRIDScoreCalculatorV2()
    calc.connect()
    # Test project: Ramky One Orbit
    prop = calc.collection.find_one({"RERA_Number": "P02400005064"})
    if prop:
        results = calc.calculate_v2_scores(prop)
        print(f"Results for {prop['ProjectName']}:")
        print(f"Status: {results['status']}")
        print(f"Warning Level: {results['warning_level']}")
        print(f"End-User Score: {results['eu_score']}/10")
        print(f"Investor Score: {results['inv_score']}/10")
    else:
        print("Project not found")

if __name__ == "__main__":
    test_v2()
