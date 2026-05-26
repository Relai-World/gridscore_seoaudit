import { Request, Response } from 'express';
import { supabaseUnifiedStorage } from '../supabase-unified-storage';
import { obfuscatePropertyDataResponse } from '../antiScraping';

export async function getPropertiesListBffHandler(req: Request, res: Response) {
  try {
    // Fetch all properties using the migrated unified storage
    const allProperties = await supabaseUnifiedStorage.getAllUnifiedProperties();
    
    const locationSet = new Set<string>();
    const propertyTypeSet = new Set<string>();
    let minPrice = Infinity;
    let maxPrice = 0;

    // Map rows and apply Data Minimization (remove all proprietary/score fields)
    const properties = allProperties.map((prop: any) => {
      
      const areaName = prop.AreaName || prop.location || 'Unknown Area';
      
      // Update aggregations
      if (areaName && areaName !== 'Unknown Area') locationSet.add(areaName);
      if (prop.propertyType) propertyTypeSet.add(prop.propertyType);
      
      const priceSqft = prop.Price_per_sft || prop.pricePerSqft || 0;
      if (priceSqft > 0) {
        minPrice = Math.min(minPrice, priceSqft);
        maxPrice = Math.max(maxPrice, priceSqft);
      }
      
      // Extract budget min/max from configurations if available
      let minBudget = 0;
      let maxBudget = 0;
      if (prop.configurations && prop.configurations.length > 0) {
          const prices = prop.configurations
              .map((c: any) => c.BaseProjectPrice || c.baseprojectprice)
              .filter((p: any) => p && typeof p === 'number' && p > 0);
          
          if (prices.length > 0) {
              minBudget = Math.min(...prices);
              maxBudget = Math.max(...prices);
          }
      }

      // DATA MINIMIZATION: Return ONLY fields needed for listing cards.
      return {
        id: prop.id,
        _id: prop._id,
        ProjectName: prop.ProjectName || 'Unknown Project',
        projectName: prop.projectName,
        BuilderName: prop.BuilderName || 'Unknown Builder',
        builderName: prop.builderName,
        AreaName: areaName,
        Area: areaName,
        location: areaName,
        PriceSheet: priceSqft,
        pricePerSqft: priceSqft,
        Possession_Date: prop.Possession_Date || '',
        Possession_date: prop.Possession_date || '',
        RERA_Number: prop.RERA_Number || '',
        propertyType: prop.propertyType || '',
        constructionStatus: prop.constructionStatus || '',
        configurations: prop.configurations || [],
        images: prop.images || [],
        minimumBudget: minBudget,
        maximumBudget: maxBudget,
        latitude: prop.latitude,
        longitude: prop.longitude,
      };
    });

    // Wrap properties with anti-scraping obfuscation if suspicious activity detected
    const securedData = obfuscatePropertyDataResponse({ properties }, req);

    const locations: string[] = [];
    locationSet.forEach(loc => locations.push(loc));
    locations.sort();

    const propertyTypes: string[] = [];
    propertyTypeSet.forEach(t => propertyTypes.push(t));
    propertyTypes.sort();

    res.json({
      properties: securedData.properties,
      locations,
      propertyTypes,
      priceRange: {
        min: minPrice === Infinity ? 0 : minPrice,
        max: maxPrice || 20000,
      },
    });

  } catch (error) {
    console.error('Error in getPropertiesListBffHandler:', error);
    res.status(500).json({ error: 'Failed to fetch properties list' });
  }
}
