import pymongo
import pandas as pd
from typing import Dict, Optional, Tuple, List
import logging
import os

class MongoGRIDScoreCalculator:
    """
    A comprehensive GRID Score Calculator that processes property data from MongoDB
    and calculates GRID Scores based on various property attributes.
    """
    
    def __init__(self, mongo_uri: str = None, db_name: str = "Relai", collection_name: str = "properties"):
        """
        Initialize the MongoDB GRID Score Calculator.
        
        Args:
            mongo_uri: MongoDB connection string
            db_name: Database name (default: "Relai")
            collection_name: Collection name (default: "properties")
        """
        self.mongo_uri = mongo_uri or os.getenv('MONGODB_URI')
        if not self.mongo_uri:
            raise ValueError("MongoDB URI must be provided via MONGODB_URI environment variable")
        self.db_name = db_name
        self.collection_name = collection_name
        self.client = None
        self.db = None
        self.collection = None
        
        # Score weights and thresholds
        self.score_weights = {
            'commute_max': 1.5,
            'aqi_max': 0.5,
            'water_max': 0.5,
            'developer_max': 2.0,
            'price_max': 2.0,
            'investment_max': 2.0,
            'construction_amenities': 1.5,
            'customer_feedback': 1.0,
            'property_living_experience': 1.0
        }
    
    def connect_to_mongodb(self) -> bool:
        """
        Connect to MongoDB database.
        
        Returns:
            bool: True if connection successful, False otherwise
        """
        try:
            self.client = pymongo.MongoClient(self.mongo_uri)
            self.db = self.client[self.db_name]
            self.collection = self.db[self.collection_name]
            # Test connection
            self.client.admin.command('ping')
            print("Successfully connected to MongoDB")
            return True
        except Exception as e:
            print(f"Failed to connect to MongoDB: {str(e)}")
            return False
    
    def calculate_commute_score(self, property_data: Dict) -> float:
        """
        Calculate commute score based on nearby amenities and connectivity.
        
        Args:
            property_data: Property document from MongoDB
            
        Returns:
            float: Commute score (max 1.5)
        """
        score = 0.0
        
        # Hospitals score (0.2 if at least 1 hospital with 4+ stars within 3km)
        hospitals = property_data.get('nearest_hospitals', [])
        hospitals_4_plus = [h for h in hospitals if h.get('rating') and float(h.get('rating', 0)) >= 4 and float(h.get('distance', '999')) <= 3]
        if len(hospitals_4_plus) >= 1:
            score += 0.2
        
        # Schools score (0.2 if at least 1 school with 4+ stars within 3km)
        schools = property_data.get('nearest_schools', [])
        schools_4_plus = [s for s in schools if s.get('rating') and float(s.get('rating', 0)) >= 4 and float(s.get('distance', '999')) <= 3]
        if len(schools_4_plus) >= 1:
            score += 0.2
        
        # Restaurants score (0.2 if at least 1 restaurant with 4+ stars within 3km)
        restaurants_4_plus = property_data.get('restaurants_above_4_stars_count', 0)
        if restaurants_4_plus >= 1:
            score += 0.2
        
        # Hitec Travel Time score (0.6 if less than 40 minutes)
        # Calculate approximate travel time based on distance to HITEC City
        # HITEC City coordinates: approximately 17.4435, 78.3772
        if 'google_place_location' in property_data:
            prop_lat = property_data['google_place_location'].get('lat', 0)
            prop_lng = property_data['google_place_location'].get('lng', 0)
            
            # Simple distance calculation (rough estimate)
            hitec_lat, hitec_lng = 17.4435, 78.3772
            distance_km = ((prop_lat - hitec_lat) ** 2 + (prop_lng - hitec_lng) ** 2) ** 0.5 * 111  # Rough km conversion
            
            # Estimate travel time (assuming average 30 km/h in traffic)
            travel_time_minutes = distance_km * 2  # Conservative estimate with traffic
            
            if travel_time_minutes < 40:
                score += 0.6
        
        # ORR Exit score (0.3 if ORR access within 10km)
        orr_access = property_data.get('nearest_orr_access', [])
        if orr_access and len(orr_access) > 0:
            orr_distance = float(orr_access[0].get('distance', '999'))
            if orr_distance <= 10:
                score += 0.3
        
        return min(score, self.score_weights['commute_max'])
    
    def calculate_aqi_score(self, property_data: Dict) -> float:
        """
        Calculate AQI score based on air quality in the area.
        
        Args:
            property_data: Property document from MongoDB
            
        Returns:
            float: AQI score (0 or 0.5)
        """
        # For now, using a simple heuristic based on location
        # You can integrate with actual AQI APIs later
        area_name = property_data.get('AreaName', '').lower()
        
        # Areas known for better air quality get higher scores
        good_aqi_areas = ['gachibowli', 'madhapur', 'kondapur', 'jubilee hills', 'banjara hills']
        
        if any(area in area_name for area in good_aqi_areas):
            return 0.5
        else:
            return 0.25  # Default moderate score
    
    def calculate_water_score(self, property_data: Dict) -> float:
        """
        Calculate water availability score.
        
        Args:
            property_data: Property document from MongoDB
            
        Returns:
            float: Water score (0, 0.25, or 0.5)
        """
        # Simple heuristic based on area development
        area_name = property_data.get('AreaName', '').lower()
        
        # Well-developed areas typically have better water supply
        excellent_water_areas = ['gachibowli', 'madhapur', 'kondapur', 'hitech city']
        good_water_areas = ['miyapur', 'kukatpally', 'begumpet', 'secunderabad']
        
        if any(area in area_name for area in excellent_water_areas):
            return 0.5
        elif any(area in area_name for area in good_water_areas):
            return 0.25
        else:
            return 0.25  # Default score
    
    def calculate_developer_reputation_score(self, property_data: Dict) -> float:
        """
        Calculate developer reputation score based on builder name and ratings.
        
        Args:
            property_data: Property document from MongoDB
            
        Returns:
            float: Developer reputation score (0-2.0)
        """
        builder_name = property_data.get('BuilderName', '').lower()
        google_rating = property_data.get('google_place_rating', 0)
        total_ratings = property_data.get('google_place_user_ratings_total', 0)
        
        score = 0.0
        
        # Premium builders get higher base scores (+1.5 pts)
        premium_builders = ['prestige', 'brigade', 'sobha', 'godrej', 'dlf', 'tata', 'mahindra', 'aparna', 'my home']
        # Good builders (+1.0 pts)
        good_builders = ['sumadhura', 'ramky', 'vasavi', 'honer', 'janapriya']
        
        if any(builder in builder_name for builder in premium_builders):
            score += 1.5
        elif any(builder in builder_name for builder in good_builders):
            score += 1.0
        else:
            score += 0.5
        
        # Add score based on Google ratings
        if google_rating >= 4.5 and total_ratings >= 100:
            score += 0.5
        elif google_rating >= 4.0 and total_ratings >= 50:
            score += 0.3
        elif google_rating >= 3.5:
            score += 0.2
        
        return min(score, self.score_weights['developer_max'])
    
    def calculate_price_score(self, property_data: Dict) -> float:
        """
        Calculate price competitiveness score.
        
        Args:
            property_data: Property document from MongoDB
            
        Returns:
            float: Price score (0-2.0)
        """
        price_per_sqft = property_data.get('PriceSheet', 0)
        area_name = property_data.get('AreaName', '').lower()
        
        # Define price benchmarks for different areas (per sqft)
        area_benchmarks = {
            'gachibowli': 8000, 'madhapur': 7500, 'kondapur': 7000,
            'miyapur': 5500, 'kukatpally': 5000, 'nizampet': 4500,
            'bachupally': 4000, 'isnapur': 4000
        }
        
        benchmark_price = 5000  # Default benchmark
        for area, price in area_benchmarks.items():
            if area in area_name:
                benchmark_price = price
                break
        
        if price_per_sqft <= benchmark_price * 0.8:  # 20% below benchmark
            return 2.0
        elif price_per_sqft <= benchmark_price:  # At or below benchmark
            return 1.5
        elif price_per_sqft <= benchmark_price * 1.2:  # Within 20% above benchmark
            return 1.0
        else:
            return 0.5
    
    def calculate_investment_score(self, property_data: Dict) -> float:
        """
        Calculate investment potential score.
        
        Args:
            property_data: Property document from MongoDB
            
        Returns:
            float: Investment score (0-2.0)
        """
        connectivity_score = property_data.get('connectivity_score', 0)
        amenities_score = property_data.get('amenities_score', 0)
        area_name = property_data.get('AreaName', '').lower()
        
        score = 0.0
        
        # Base score from connectivity
        if connectivity_score >= 80:
            score += 0.8
        elif connectivity_score >= 60:
            score += 0.6
        elif connectivity_score >= 40:
            score += 0.4
        else:
            score += 0.2
        
        # Base score from amenities
        if amenities_score >= 80:
            score += 0.6
        elif amenities_score >= 60:
            score += 0.4
        else:
            score += 0.2
        
        # High growth areas get higher scores (+0.6 pts)
        high_growth_areas = [
            'gachibowli', 'madhapur', 'kondapur', 'financial district', 
            'narsingi', 'kollur', 'tellapur', 'neopolis', 'kokapet', 
            'velimela', 'mokila', 'gandipet'
        ]
        emerging_areas = ['bachupally', 'nizampet', 'kompally']
        
        if any(area in area_name for area in high_growth_areas):
            score += 0.6
        elif any(area in area_name for area in emerging_areas):
            score += 0.4
        else:
            score += 0.2
        
        return min(score, self.score_weights['investment_max'])
    
    def calculate_property_living_experience_score(self, property_data: Dict) -> float:
        """
        Calculate property living experience score based on ceiling height, 
        carpet area ratio, ground vehicle movement, open space, and density.
        
        Args:
            property_data: Property document from MongoDB
            
        Returns:
            float: Property living experience score (0-1.0)
        """
        score = 0.0
        
        # 1. Ceiling Height Score (max 0.2)
        ceiling_height = property_data.get('ceiling_height', 0)
        if ceiling_height is None:
            ceiling_height = 0
        try:
            ceiling_height = float(ceiling_height)
        except (ValueError, TypeError):
            ceiling_height = 0
            
        if ceiling_height >= 9.8:
            score += 0.2
        elif ceiling_height >= 9:
            score += 0.1
        # below 9: 0 points
        
        # 2. Salable to Carpet Area Percentage Score (max 0.2)
        carpet_area_percentage = property_data.get('salable_to_carpet_percentage', 0)
        if carpet_area_percentage is None:
            carpet_area_percentage = property_data.get('carpet_area_percentage', 0)
        if carpet_area_percentage is None:
            carpet_area_percentage = 0
        try:
            carpet_area_percentage = float(carpet_area_percentage)
        except (ValueError, TypeError):
            carpet_area_percentage = 0
            
        if carpet_area_percentage >= 70:
            score += 0.2
        elif carpet_area_percentage >= 60:
            score += 0.1
        # below 60: 0 points
        
        # 3. Ground Vehicle Movement Score (max 0.2)
        ground_vehicle_movement = property_data.get('ground_vehicle_movement', '').lower()
        if ground_vehicle_movement == 'no':
            score += 0.2
        elif ground_vehicle_movement == 'partial':
            score += 0.15
        elif ground_vehicle_movement == 'yes':
            score += 0.1
        
        # 4. Open Area Score (max 0.2)
        total_land_area = property_data.get('total_land_area', 0)
        open_space = property_data.get('open_space', 0)
        if total_land_area is None:
            total_land_area = 0
        if open_space is None:
            open_space = 0
        try:
            total_land_area = float(total_land_area)
            open_space = float(open_space)
        except (ValueError, TypeError):
            total_land_area = 0
            open_space = 0
        
        if total_land_area > 0:
            if total_land_area < 5:
                # Below 5 acres: 30% threshold
                if open_space >= 30:
                    score += 0.2
                else:
                    score += 0.1
            elif total_land_area < 10:
                # 5-10 acres: 70% threshold
                if open_space >= 70:
                    score += 0.2
                else:
                    score += 0.1
            elif total_land_area < 20:
                # 10-20 acres: 75% threshold
                if open_space >= 75:
                    score += 0.2
                else:
                    score += 0.1
            else:
                # 20+ acres: 78% threshold
                if open_space >= 78:
                    score += 0.2
                else:
                    score += 0.1
        
        # 5. Density Score (max 0.2) - total units / total land area
        total_units = property_data.get('total_units', 0)
        if total_units is None:
            total_units = property_data.get('TotalUnits', 0)
        if total_units is None:
            total_units = 0
        try:
            total_units = float(total_units)
        except (ValueError, TypeError):
            total_units = 0
        
        if total_land_area > 0 and total_units > 0:
            density = total_units / total_land_area
            
            if total_land_area < 5:
                # Below 5 acres
                if density < 100:
                    score += 0.2
                elif density <= 120:
                    score += 0.1
                # 120+: 0 points
            elif total_land_area < 10:
                # 5-10 acres
                if density < 120:
                    score += 0.2
                elif density <= 150:
                    score += 0.1
                # 150+: 0 points
            elif total_land_area < 20:
                # 10-20 acres
                if density < 140:
                    score += 0.2
                elif density <= 180:
                    score += 0.1
                # 180+: 0 points
            else:
                # 20+ acres
                if density < 150:
                    score += 0.2
                elif density <= 190:
                    score += 0.1
                # 190+: 0 points
        
        return min(score, self.score_weights['property_living_experience'])
    
    def calculate_grid_score(self, property_data: Dict) -> Tuple[float, Dict[str, float]]:
        """
        Calculate the complete GRID Score for a property.
        
        Args:
            property_data: Property document from MongoDB
            
        Returns:
            Tuple of (total_grid_score, individual_scores_breakdown)
        """
        scores = {}
        
        # Calculate individual component scores
        scores['Commute_Score'] = self.calculate_commute_score(property_data)
        scores['AQI_Score'] = self.calculate_aqi_score(property_data)
        scores['Water_Score'] = self.calculate_water_score(property_data)
        scores['Developer_Reputation_Score'] = self.calculate_developer_reputation_score(property_data)
        scores['Price_Score'] = self.calculate_price_score(property_data)
        scores['Investment_Score'] = self.calculate_investment_score(property_data)
        
        # Constant scores
        scores['Construction_Amenities_Score'] = self.score_weights['construction_amenities']
        scores['Customer_Feedback_Score'] = self.score_weights['customer_feedback']
        
        # Dynamic Property Living Experience Score (based on ceiling height, carpet area, vehicle movement, open space, density)
        scores['Property_Living_Experience_Score'] = self.calculate_property_living_experience_score(property_data)
        
        # Calculate total GRID Score
        total_score = sum(scores.values())
        
        # Normalize to 10 scale (optional)
        normalized_score = (total_score / 10) * 10
        
        return round(normalized_score, 2), scores
    
    def get_property_grid_score(self, project_name: str) -> Tuple[float, Dict[str, float]]:
        """
        Get GRID Score for a specific property by name.
        
        Args:
            project_name: Name of the project
            
        Returns:
            Tuple of (grid_score, individual_scores_breakdown)
        """
        if not self.connect_to_mongodb():
            return 0.0, {}
        
        try:
            # Find property by project name (case-insensitive)
            property_doc = self.collection.find_one({
                "ProjectName": {"$regex": f"^{project_name}$", "$options": "i"}
            })
            
            if not property_doc:
                print(f"Property '{project_name}' not found")
                return 0.0, {}
            
            grid_score, breakdown = self.calculate_grid_score(property_doc)
            return grid_score, breakdown
            
        except Exception as e:
            print(f"Error retrieving property: {str(e)}")
            return 0.0, {}
        finally:
            if self.client:
                self.client.close()
    
    def calculate_all_grid_scores(self, limit: int = None) -> List[Dict]:
        """
        Calculate GRID Scores for all properties in the database.
        
        Args:
            limit: Maximum number of properties to process (None for all)
            
        Returns:
            List of dictionaries with property details and GRID scores
        """
        if not self.connect_to_mongodb():
            return []
        
        try:
            # Get all properties
            cursor = self.collection.find({})
            if limit:
                cursor = cursor.limit(limit)
            
            results = []
            processed_count = 0
            
            for property_doc in cursor:
                try:
                    grid_score, breakdown = self.calculate_grid_score(property_doc)
                    
                    result = {
                        'ProjectName': property_doc.get('ProjectName', 'Unknown'),
                        'BuilderName': property_doc.get('BuilderName', 'Unknown'),
                        'AreaName': property_doc.get('AreaName', 'Unknown'),
                        'PriceSheet': property_doc.get('PriceSheet', 0),
                        'GRID_Score': grid_score,
                        'Score_Breakdown': breakdown,
                        'Google_Rating': property_doc.get('google_place_rating', 0),
                        'Total_Reviews': property_doc.get('google_place_user_ratings_total', 0)
                    }
                    
                    results.append(result)
                    processed_count += 1
                    
                    if processed_count % 100 == 0:
                        print(f"Processed {processed_count} properties...")
                        
                except Exception as e:
                    print(f"Error processing property {property_doc.get('ProjectName', 'Unknown')}: {str(e)}")
                    continue
            
            print(f"Successfully processed {len(results)} properties")
            return results
            
        except Exception as e:
            print(f"Error calculating GRID scores: {str(e)}")
            return []
        finally:
            if self.client:
                self.client.close()
    
    def update_grid_scores_in_db(self, limit: int = None) -> bool:
        """
        Calculate and update GRID Scores directly in the MongoDB database.
        Only processes properties with missing, null, or non-numeric GRID_Score values.
        
        Args:
            limit: Maximum number of properties to update (None for all)
            
        Returns:
            bool: True if successful, False otherwise
        """
        if not self.connect_to_mongodb():
            return False
        
        try:
            # Query for properties that need GRID Score calculation
            # Find properties where GRID_Score is missing, null, or not a number
            query = {
                "$or": [
                    {"GRID_Score": {"$exists": False}},
                    {"GRID_Score": None},
                    {"GRID_Score": {"$type": "string"}},  # Catch any string values like "Available Soon"
                    {"$expr": {"$ne": [{"$type": "$GRID_Score"}, "double"]}}
                ]
            }
            
            cursor = self.collection.find(query)
            if limit:
                cursor = cursor.limit(limit)
            
            # Count how many properties need updating
            properties_to_update = list(cursor)
            print(f"Found {len(properties_to_update)} properties that need GRID Score calculation")
            
            updated_count = 0
            
            for property_doc in properties_to_update:
                try:
                    grid_score, breakdown = self.calculate_grid_score(property_doc)
                    
                    # Update the document with new GRID score
                    self.collection.update_one(
                        {'_id': property_doc['_id']},
                        {
                            '$set': {
                                'GRID_Score': grid_score,
                                'GRID_Score_Breakdown': breakdown,
                                'GRID_Score_Updated': pd.Timestamp.now()
                            }
                        }
                    )
                    
                    updated_count += 1
                    
                    if updated_count % 100 == 0:
                        print(f"Updated {updated_count} properties...")
                        
                except Exception as e:
                    print(f"Error updating property {property_doc.get('ProjectName', 'Unknown')}: {str(e)}")
                    continue
            
            print(f"Successfully updated GRID scores for {updated_count} properties")
            return True
            
        except Exception as e:
            print(f"Error updating GRID scores in database: {str(e)}")
            return False
        finally:
            if self.client:
                self.client.close()
    
    def recalculate_all_grid_scores_in_db(self, limit: int = None) -> bool:
        """
        Recalculate and update GRID Scores for ALL properties in the MongoDB database.
        This is used when the calculation logic changes and all scores need to be refreshed.
        
        Args:
            limit: Maximum number of properties to update (None for all)
            
        Returns:
            bool: True if successful, False otherwise
        """
        if not self.connect_to_mongodb():
            return False
        
        try:
            # Get ALL properties
            cursor = self.collection.find({})
            if limit:
                cursor = cursor.limit(limit)
            
            properties_to_update = list(cursor)
            print(f"Found {len(properties_to_update)} properties to recalculate GRID Score")
            
            updated_count = 0
            
            for property_doc in properties_to_update:
                try:
                    grid_score, breakdown = self.calculate_grid_score(property_doc)
                    
                    # Update the document with new GRID score
                    self.collection.update_one(
                        {'_id': property_doc['_id']},
                        {
                            '$set': {
                                'GRID_Score': grid_score,
                                'GRID_Score_Breakdown': breakdown,
                                'GRID_Score_Updated': pd.Timestamp.now()
                            }
                        }
                    )
                    
                    updated_count += 1
                    
                    if updated_count % 50 == 0:
                        print(f"Recalculated {updated_count} properties...")
                        
                except Exception as e:
                    print(f"Error recalculating property {property_doc.get('ProjectName', 'Unknown')}: {str(e)}")
                    continue
            
            print(f"Successfully recalculated GRID scores for {updated_count} properties")
            return True
            
        except Exception as e:
            print(f"Error recalculating GRID scores in database: {str(e)}")
            return False
        finally:
            if self.client:
                self.client.close()
    
    def get_top_properties(self, limit: int = 10) -> List[Dict]:
        """
        Get top properties by GRID Score.
        
        Args:
            limit: Number of top properties to return
            
        Returns:
            List of top properties with their GRID scores
        """
        if not self.connect_to_mongodb():
            return []
        
        try:
            # Get properties sorted by GRID_Score in descending order
            cursor = self.collection.find(
                {"GRID_Score": {"$exists": True}},
                {
                    "ProjectName": 1,
                    "BuilderName": 1, 
                    "AreaName": 1,
                    "PriceSheet": 1,
                    "GRID_Score": 1,
                    "google_place_rating": 1,
                    "google_place_user_ratings_total": 1
                }
            ).sort("GRID_Score", -1).limit(limit)
            
            return list(cursor)
            
        except Exception as e:
            print(f"Error getting top properties: {str(e)}")
            return []
        finally:
            if self.client:
                self.client.close()

def main():
    """
    Example usage of the MongoDB GRID Score Calculator
    """
    calculator = MongoGRIDScoreCalculator()
    
    # Example 1: Calculate GRID Score for a specific property
    print("=== Getting GRID Score for 'signature fortius' ===")
    grid_score, breakdown = calculator.get_property_grid_score("signature fortius")
    
    if grid_score > 0:
        print(f"GRID Score: {grid_score}/10")
        print("\nScore Breakdown:")
        for component, score in breakdown.items():
            print(f"  {component}: {score:.2f}")
    
    print("\n" + "="*50)
    
    # Example 2: Calculate GRID Scores for first 10 properties
    print("=== Calculating GRID Scores for sample properties ===")
    results = calculator.calculate_all_grid_scores(limit=10)
    
    if results:
        print(f"\nProcessed {len(results)} properties:")
        for prop in sorted(results, key=lambda x: x['GRID_Score'], reverse=True):
            print(f"{prop['ProjectName']}: {prop['GRID_Score']}/10 (by {prop['BuilderName']})")
    
    # Example 3: Update GRID Scores in database (uncomment to run)
    # print("\n=== Updating GRID Scores in Database ===")
    # success = calculator.update_grid_scores_in_db(limit=10)
    # if success:
    #     print("GRID Scores updated successfully!")

if __name__ == "__main__":
    main()