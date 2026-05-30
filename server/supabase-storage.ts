import { supabase } from './supabase';
import {
  IUser,
  IContactInquiry,
  IProperty,
  IPaymentTransaction
} from '../shared/mongodb-schemas';
import { IStorage } from './mongodb-storage';

/**
 * Supabase Storage Implementation
 * Replaces MongoDB storage with Supabase PostgreSQL database
 */
export class SupabaseStorage implements IStorage {
  // ============================================
  // USER METHODS
  // ============================================
  async getUser(id: string): Promise<IUser | null> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', id)
        .single();

      if (error || !data) return null;

      return {
        _id: data.id,
        id: data.id,
        username: data.username,
        password: data.password,
        createdAt: new Date(data.created_at),
        updatedAt: new Date(data.updated_at)
      } as IUser;
    } catch (error) {
      console.error('Error getting user by ID:', error);
      return null;
    }
  }

  async getUserByUsername(username: string): Promise<IUser | null> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('username', username)
        .single();

      if (error || !data) return null;

      return {
        _id: data.id,
        id: data.id,
        username: data.username,
        password: data.password,
        createdAt: new Date(data.created_at),
        updatedAt: new Date(data.updated_at)
      } as IUser;
    } catch (error) {
      console.error('Error getting user by username:', error);
      return null;
    }
  }

  async createUser(user: { username: string; password: string }): Promise<IUser> {
    try {
      const { data, error } = await supabase
        .from('users')
        .insert({
          username: user.username,
          password: user.password
        })
        .select()
        .single();

      if (error) throw error;

      return {
        _id: data.id,
        id: data.id,
        username: data.username,
        password: data.password,
        createdAt: new Date(data.created_at),
        updatedAt: new Date(data.updated_at)
      } as IUser;
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  }

  // ============================================
  // CONTACT INQUIRY METHODS
  // ============================================
  async createContactInquiry(inquiry: {
    name: string;
    phone: string;
    email: string;
    meetingTime: Date;
    propertyName: string;
  }): Promise<IContactInquiry> {
    try {
      const { data, error } = await supabase
        .from('contact_inquiries')
        .insert({
          name: inquiry.name,
          phone: inquiry.phone,
          email: inquiry.email,
          meeting_time: inquiry.meetingTime.toISOString(),
          property_name: inquiry.propertyName
        })
        .select()
        .single();

      if (error) throw error;

      return {
        _id: data.id,
        id: data.id,
        name: data.name,
        phone: data.phone,
        email: data.email,
        meetingTime: new Date(data.meeting_time),
        propertyName: data.property_name,
        createdAt: new Date(data.created_at),
        updatedAt: new Date(data.updated_at)
      } as IContactInquiry;
    } catch (error) {
      console.error('Error creating contact inquiry:', error);
      throw error;
    }
  }

  // ============================================
  // PROPERTY METHODS (using unified_data_DataType_Raghu table)
  // ============================================
  async getAllProperties(filters?: {
    search?: string;
    location?: string;
    propertyType?: string;
    minPrice?: number;
    maxPrice?: number;
    bedrooms?: number;
    minPricePerSqft?: number;
    maxPricePerSqft?: number;
    configurations?: string;
    constructionStatus?: string;
    communityType?: string;
    possessionTimeline?: string;
  }, listView?: boolean): Promise<IProperty[]> {
    try {
      let query = supabase.from('unified_data_datatype_raghu').select('*');

      // Apply filters (using unified_data_datatype_raghu column names)
      if (filters?.search) {
        const searchTerm = filters.search.toLowerCase();
        query = query.or(`projectname.ilike.%${searchTerm}%,buildername.ilike.%${searchTerm}%,projectlocation.ilike.%${searchTerm}%,areaname.ilike.%${searchTerm}%`);
      }

      if (filters?.location && String(filters.location) !== 'any') {
        query = query.or(`projectlocation.ilike.%${filters.location}%,areaname.ilike.%${filters.location}%`);
      }

      if (filters?.propertyType) {
        query = query.ilike('project_type', `%${filters.propertyType}%`);
      }

      if (filters?.minPrice) {
        // unified_data_DataType_Raghu uses baseprojectprice as text, need to cast
        query = query.filter('baseprojectprice', 'gte', filters.minPrice.toString());
      }

      if (filters?.maxPrice) {
        query = query.filter('baseprojectprice', 'lte', filters.maxPrice.toString());
      }

      if (filters?.bedrooms) {
        query = query.eq('bhk', filters.bedrooms.toString());
      }

      if (filters?.minPricePerSqft) {
        query = query.filter('price_per_sft', 'gte', filters.minPricePerSqft.toString());
      }

      if (filters?.maxPricePerSqft) {
        query = query.filter('price_per_sft', 'lte', filters.maxPricePerSqft.toString());
      }

      if (filters?.constructionStatus) {
        query = query.ilike('construction_status', `%${filters.constructionStatus}%`);
      }

      if (filters?.communityType) {
        query = query.ilike('communitytype', `%${filters.communityType}%`);
      }

      // Possession timeline filtering
      if (filters?.possessionTimeline && filters.possessionTimeline !== 'any') {
        const timeline = String(filters.possessionTimeline).toLowerCase();
        query = query.ilike('possession_date', `%${timeline}%`);
      }

      // Order by Google reviews count, then creation date
      query = query.order('google_place_user_ratings_total', { ascending: false, nullsFirst: false });
      query = query.order('createdat', { ascending: false });

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching properties:', error);
        return [];
      }

      if (!data) return [];

      // Transform unified_data_DataType_Raghu to match IProperty interface
      // Use the existing mapping from supabase-unified-storage
      return data.map((item: any) => {
        // Use the same mapping logic as supabaseUnifiedStorage
        return this.transformUnifiedDataToProperty(item);
      });
    } catch (error) {
      console.error('Error getting all properties:', error);
      return [];
    }
  }

  async getPropertyById(id: string): Promise<IProperty | null> {
    try {
      // unified_data_DataType_Raghu uses bigint id
      const numericId = parseInt(id, 10);
      
      let { data, error } = await supabase
        .from('"unified_data_DataType_Raghu"')
        .select('*')
        .eq('id', isNaN(numericId) ? id : numericId)
        .single();

      if (error || !data) return null;

      return this.transformUnifiedDataToProperty(data);
    } catch (error) {
      console.error('Error getting property by ID:', error);
      return null;
    }
  }

  async createProperty(property: any): Promise<IProperty> {
    try {
      const propertyData = this.transformPropertyToUnifiedData(property);

      const { data, error } = await supabase
        .from('"unified_data_DataType_Raghu"')
        .insert(propertyData)
        .select()
        .single();

      if (error) throw error;

      return this.transformUnifiedDataToProperty(data);
    } catch (error) {
      console.error('Error creating property:', error);
      throw error;
    }
  }

  async importPropertiesFromSpreadsheet(sheetData: any[]): Promise<IProperty[]> {
    try {
      const properties: IProperty[] = [];
      const batchSize = 100;

      for (let i = 0; i < sheetData.length; i += batchSize) {
        const batch = sheetData.slice(i, i + batchSize);
        const transformedBatch = batch.map(row => this.transformPropertyToSupabase({
          developerName: row.developerName || row.DeveloperName,
          reraNumber: row.reraNumber || row.RERA_Number,
          projectName: row.projectName || row.ProjectName,
          constructionStatus: row.constructionStatus || row.ConstructionStatus,
          propertyType: row.propertyType || row.PropertyType,
          location: row.location || row.Location,
          possessionDate: row.possessionDate || row.PossessionDate,
          isGatedCommunity: row.isGatedCommunity === 'Yes' || row.IsGatedCommunity === 'Yes',
          totalUnits: parseInt(row.totalUnits || row.TotalUnits) || undefined,
          areaSizeAcres: parseFloat(row.areaSizeAcres || row.AreaSizeAcres) || undefined,
          configurations: row.configurations || row.Configurations,
          minSizeSqft: parseInt(row.minSizeSqft || row.MinSizeSqft) || undefined,
          maxSizeSqft: parseInt(row.maxSizeSqft || row.MaxSizeSqft) || undefined,
          pricePerSqft: parseFloat(row.pricePerSqft || row.PricePerSqft) || undefined,
          pricePerSqftOTP: parseFloat(row.pricePerSqftOTP || row.PricePerSqftOTP) || undefined,
          price: parseFloat(row.price || row.Price) || 0,
          longitude: parseFloat(row.longitude || row.Longitude) || undefined,
          latitude: parseFloat(row.latitude || row.Latitude) || undefined,
          projectDocumentsLink: row.projectDocumentsLink || row.ProjectDocumentsLink,
          source: row.source || row.Source,
          builderContactInfo: row.builderContactInfo || row.BuilderContactInfo,
          listingType: row.listingType || row.ListingType,
          loanApprovedBanks: Array.isArray(row.loanApprovedBanks) ? row.loanApprovedBanks : (row.loanApprovedBanks ? [row.loanApprovedBanks] : []),
          nearbyLocations: Array.isArray(row.nearbyLocations) ? row.nearbyLocations : (row.nearbyLocations ? [row.nearbyLocations] : []),
          remarksComments: row.remarksComments || row.RemarksComments,
          amenities: Array.isArray(row.amenities) ? row.amenities : (row.amenities ? [row.amenities] : []),
          faq: Array.isArray(row.faq) ? row.faq : (row.faq ? [row.faq] : []),
          name: row.name || row.Name || row.projectName || row.ProjectName,
          bedrooms: parseInt(row.bedrooms || row.Bedrooms) || undefined,
          bathrooms: parseInt(row.bathrooms || row.Bathrooms) || undefined,
          area: parseInt(row.area || row.Area) || 0,
          description: row.description || row.Description,
          features: Array.isArray(row.features) ? row.features : (row.features ? [row.features] : []),
          images: Array.isArray(row.images) ? row.images : (row.images ? [row.images] : []),
          builder: row.builder || row.Builder,
          possession: row.possession || row.Possession,
          rating: parseFloat(row.rating || row.Rating) || undefined
        }));

        const { data, error } = await supabase
          .from('"unified_data_DataType_Raghu"')
          .insert(transformedBatch)
          .select();

        if (error) {
          console.error(`Error importing batch ${i / batchSize + 1}:`, error);
          continue;
        }

        if (data) {
          properties.push(...data.map(this.transformUnifiedDataToProperty));
        }
      }

      return properties;
    } catch (error) {
      console.error('Error importing properties from spreadsheet:', error);
      throw error;
    }
  }

  async updatePropertyImages(id: string, images: string[]): Promise<boolean> {
    try {
      // Store images in amenities_raw_data as JSON
      const numericId = parseInt(id, 10);
      const { data: existing } = await supabase
        .from('"unified_data_DataType_Raghu"')
        .select('amenities_raw_data')
        .eq('id', isNaN(numericId) ? id : numericId)
        .single();

      let rawData: any = {};
      if (existing?.amenities_raw_data) {
        try {
          rawData = JSON.parse(existing.amenities_raw_data);
        } catch (e) {
          rawData = {};
        }
      }

      rawData.images = images;

      const { error } = await supabase
        .from('"unified_data_DataType_Raghu"')
        .update({ 
          amenities_raw_data: JSON.stringify(rawData),
          amenities_updated_at: new Date().toISOString()
        })
        .eq('id', isNaN(numericId) ? id : numericId);

      return !error;
    } catch (error) {
      console.error('Error updating property images:', error);
      return false;
    }
  }

  async updatePropertyCoordinates(id: string, latitude: number, longitude: number): Promise<boolean> {
    try {
      const numericId = parseInt(id, 10);
      const { error } = await supabase
        .from('"unified_data_DataType_Raghu"')
        .update({ 
          google_place_location: `${latitude},${longitude}`,
          google_maps_location: `${latitude},${longitude}`
        })
        .eq('id', isNaN(numericId) ? id : numericId);

      return !error;
    } catch (error) {
      console.error('Error updating property coordinates:', error);
      return false;
    }
  }

  async getUniquePropertyTypes(): Promise<{ propertyType: string }[]> {
    try {
      const { data, error } = await supabase
        .from('"unified_data_DataType_Raghu"')
        .select('project_type')
        .not('project_type', 'is', null);

      if (error || !data) return [];

      const uniqueTypes = Array.from(new Set(data.map(p => p.project_type)));
      return uniqueTypes.map(type => ({ propertyType: type || '' }));
    } catch (error) {
      console.error('Error getting unique property types:', error);
      return [];
    }
  }

  // ============================================
  // PAYMENT TRANSACTION METHODS
  // ============================================
  async createPaymentTransaction(transaction: {
    txnid: string;
    amount: number;
    productInfo: string;
    userEmail: string;
    userName: string;
    userPhone: string;
    payuHash: string;
  }): Promise<IPaymentTransaction> {
    try {
      const { data, error } = await supabase
        .from('payment_transactions')
        .insert({
          transaction_id: transaction.txnid,
          amount: transaction.amount,
          product_info: transaction.productInfo,
          customer_email: transaction.userEmail,
          customer_name: transaction.userName,
          customer_phone: transaction.userPhone,
          hash: transaction.payuHash,
          status: 'initiated'
        })
        .select()
        .single();

      if (error) throw error;

      return this.transformPaymentTransactionFromSupabase(data);
    } catch (error) {
      console.error('Error creating payment transaction:', error);
      throw error;
    }
  }

  async getPaymentTransaction(txnid: string): Promise<IPaymentTransaction | null> {
    try {
      const { data, error } = await supabase
        .from('payment_transactions')
        .select('*')
        .eq('transaction_id', txnid)
        .single();

      if (error || !data) return null;

      return this.transformPaymentTransactionFromSupabase(data);
    } catch (error) {
      console.error('Error getting payment transaction:', error);
      return null;
    }
  }

  async updatePaymentTransactionStatus(txnid: string, updates: {
    status: string;
    responseHash?: string;
    mihpayid?: string;
    mode?: string;
    bankRefNum?: string;
    additionalCharges?: number;
  }): Promise<IPaymentTransaction | null> {
    try {
      const updateData: any = {
        status: updates.status
      };

      if (updates.responseHash) updateData.hash = updates.responseHash;
      if (updates.mihpayid) updateData.mihpayid = updates.mihpayid;
      if (updates.mode) updateData.mode = updates.mode;
      if (updates.bankRefNum) updateData.bank_ref_num = updates.bankRefNum;
      if (updates.additionalCharges !== undefined) updateData.additional_charges = updates.additionalCharges;

      const { data, error } = await supabase
        .from('payment_transactions')
        .update(updateData)
        .eq('transaction_id', txnid)
        .select()
        .single();

      if (error || !data) return null;

      return this.transformPaymentTransactionFromSupabase(data);
    } catch (error) {
      console.error('Error updating payment transaction:', error);
      return null;
    }
  }

  // ============================================
  // BLOG METHODS (Already migrated to Supabase)
  // ============================================
  // Blog methods are already handled by admin-blog.ts using Supabase
  // These are kept for interface compatibility but should not be used
  async getBlogPosts(filters?: {
    status?: string;
    category?: string;
    authorId?: string;
  }): Promise<any[]> {
    console.warn('getBlogPosts: Blog posts are handled by Supabase in admin-blog.ts');
    return [];
  }

  async getBlogPostById(id: string): Promise<any | null> {
    console.warn('getBlogPostById: Blog posts are handled by Supabase in admin-blog.ts');
    return null;
  }

  async getBlogPostBySlug(slug: string): Promise<any | null> {
    console.warn('getBlogPostBySlug: Blog posts are handled by Supabase in admin-blog.ts');
    return null;
  }

  async createBlogPost(post: any): Promise<any> {
    console.warn('createBlogPost: Blog posts are handled by Supabase in admin-blog.ts');
    throw new Error('Use admin-blog.ts API for blog posts');
  }

  async updateBlogPost(id: string, updates: any): Promise<any | null> {
    console.warn('updateBlogPost: Blog posts are handled by Supabase in admin-blog.ts');
    return null;
  }

  async deleteBlogPost(id: string): Promise<boolean> {
    console.warn('deleteBlogPost: Blog posts are handled by Supabase in admin-blog.ts');
    return false;
  }

  // ============================================
  // BLOG ADMIN METHODS
  // ============================================
  async getBlogAdminById(id: string): Promise<any | null> {
    console.warn('getBlogAdminById: Blog admins are handled by Supabase in admin-blog.ts');
    return null;
  }

  async getBlogAdminByUsername(username: string): Promise<any | null> {
    console.warn('getBlogAdminByUsername: Blog admins are handled by Supabase in admin-blog.ts');
    return null;
  }

  async createBlogAdmin(admin: any): Promise<any> {
    console.warn('createBlogAdmin: Blog admins are handled by Supabase in admin-blog.ts');
    throw new Error('Use admin-blog.ts API for blog admins');
  }

  // ============================================
  // SESSION METHODS
  // ============================================
  async createAdminSession(session: {
    sessionId: string;
    userId: string;
    expiresAt: Date;
  }): Promise<any> {
    console.warn('createAdminSession: Admin sessions are handled by stateless JWT tokens in admin-auth.ts');
    // Sessions are stateless - no database storage needed
    return {
      sessionId: session.sessionId,
      userId: session.userId,
      expiresAt: session.expiresAt,
      createdAt: new Date()
    } as any;
  }

  async getAdminSession(sessionId: string): Promise<any | null> {
    console.warn('getAdminSession: Admin sessions are stateless JWT tokens - use admin-auth.ts verifyToken');
    // Sessions are stateless - token verification is done via JWT
    return null;
  }

  async deleteAdminSession(sessionId: string): Promise<boolean> {
    console.warn('deleteAdminSession: Admin sessions are stateless - no deletion needed');
    // Sessions are stateless - no database deletion needed
    return true;
  }

  // ============================================
  // HELPER METHODS - TRANSFORM DATA
  // ============================================
  // Transform unified_data_DataType_Raghu to IProperty (using same logic as supabase-unified-storage)
  private transformUnifiedDataToProperty(u: any): IProperty {
    const safeParseInt = (val: string | null | undefined): number | undefined => {
      if (!val) return undefined;
      const parsed = parseInt(val, 10);
      return isNaN(parsed) ? undefined : parsed;
    };

    const safeParseFloat = (val: string | null | undefined): number | undefined => {
      if (!val) return undefined;
      const parsed = parseFloat(val);
      return isNaN(parsed) ? undefined : parsed;
    };

    const splitList = (val: string | null | undefined): string[] | undefined => {
      if (!val) return undefined;
      return val.split(',').map(s => s.trim()).filter(s => s.length > 0);
    };

    const safeParseJSON = (val: string | null | undefined): any => {
      if (!val) return [];
      try {
        return JSON.parse(val);
      } catch (e) {
        return [];
      }
    };

    // Parse configurations and images from amenities_raw_data
    const rawData = safeParseJSON(u.amenities_raw_data);
    let configurationDetails: any[] = [];
    let images: string[] = [];

    if (Array.isArray(rawData)) {
      configurationDetails = rawData;
    } else if (typeof rawData === 'object' && rawData !== null) {
      configurationDetails = Array.isArray(rawData['configurations']) ? rawData['configurations'] : [];
      images = Array.isArray(rawData['images']) ? rawData['images'] : [];
    }

    // Fallback configuration from flat fields
    if (configurationDetails.length === 0 && u.bhk) {
      configurationDetails = [{
        type: u.bhk || '',
        BaseProjectPrice: safeParseFloat(u.baseprojectprice) || 0,
        saleable_area: safeParseInt(u.sqfeet) || 0,
        sizeRange: safeParseInt(u.sqfeet) || 0,
        facing: u.facing || ''
      }];
    }

    // Parse location coordinates
    let latitude: number | undefined;
    let longitude: number | undefined;
    if (u.google_place_location) {
      const coords = u.google_place_location.split(',');
      if (coords.length === 2) {
        latitude = safeParseFloat(coords[0]);
        longitude = safeParseFloat(coords[1]);
      }
    }

    return {
      _id: u.id.toString(),
      id: u.id.toString(),
      // Normalize names so code that expects either Mongo-style or Supabase-style
      // fields continues to work.
      projectName: u.projectname || '',
      developerName: u.buildername || '',
      ProjectName: u.projectname || '',
      BuilderName: u.buildername || '',
      AreaName: u.areaname || u.projectlocation || '',
      RERA_Number: u.rera_number || '',
      configurationDetails: configurationDetails,
      configurations: configurationDetails,
      location: u.projectlocation || u.areaname || '',
      latitude: latitude,
      longitude: longitude,
      status: u.status || u.construction_status || '',
      constructionStatus: u.construction_status || '',
      propertyType: u.project_type || '',
      communityType: u.communitytype || '',
      totalUnits: safeParseInt(u.total_number_of_units),
      totalTowers: safeParseInt(u.number_of_towers),
      projectArea: u.total_land_area,
      possessionDate: u.possession_date,
      Possession_Date: u.possession_date,
      Possession_date: u.possession_date,
      launchDate: u.project_launch_date,
      pricePerSqft: safeParseFloat(u.price_per_sft),
      Price_per_sft: safeParseFloat(u.price_per_sft),
      amenities: splitList(u.external_amenities),
      top_facilities: splitList(u.external_amenities),
      specifications: splitList(u.specification),
      images: images,
      google_place_id: u.google_place_id || undefined,
      google_place_name: u.google_place_name || undefined,
      google_place_address: u.google_place_address || undefined,
      google_place_rating: safeParseFloat(u.google_place_rating),
      google_place_user_ratings_total: safeParseInt(u.google_place_user_ratings_total),
      GRID_Score: safeParseFloat(u.GRID_Score),
      connectivity_score: safeParseFloat(u.connectivity_score),
      amenities_score: safeParseFloat(u.amenities_score),
      description: u.projectbrochure || '',
      aboutProject: u.notes_comments_on_lead_registration_workflow || '',
      Area: u.areaname || u.projectlocation || '',
      name: u.projectname || '',
      price: safeParseFloat(u.baseprojectprice) || 0,
      bedrooms: safeParseInt(u.bhk),
      createdAt: u.createdat ? new Date(u.createdat) : new Date(),
      updatedAt: u.updatedat ? new Date(u.updatedat) : new Date(),
      area: safeParseInt(u.sqfeet) || 0, // Required field
    } as unknown as IProperty;
  }

  // Legacy method - kept for compatibility but uses unified_data_DataType_Raghu
  private transformPropertyFromSupabase(data: any): IProperty {
    return this.transformUnifiedDataToProperty(data);
  }

  // Unused legacy method - kept for reference
  private transformPropertyFromSupabaseLegacy(data: any): IProperty {
    return {
      _id: data.id,
      id: data.id,
      developerName: data.developer_name,
      reraNumber: data.rera_number || data.rera_number_legacy,
      projectName: data.project_name || data.project_name_legacy,
      constructionStatus: data.construction_status,
      propertyType: data.property_type,
      location: data.location,
      possessionDate: data.possession_date || data.possession_date_legacy,
      isGatedCommunity: data.is_gated_community,
      totalUnits: data.total_units,
      areaSizeAcres: data.area_size_acres,
      minSizeSqft: data.min_size_sqft,
      maxSizeSqft: data.max_size_sqft,
      pricePerSqft: data.price_per_sqft || data.price_per_sft,
      pricePerSqftOTP: data.price_per_sqft_otp,
      price: data.price,
      longitude: data.longitude,
      latitude: data.latitude,
      projectDocumentsLink: data.project_documents_link,
      source: data.source,
      builderContactInfo: data.builder_contact_info,
      listingType: data.listing_type,
      loanApprovedBanks: data.loan_approved_banks || [],
      nearbyLocations: data.nearby_locations || [],
      remarksComments: data.remarks_comments,
      amenities: data.amenities || [],
      faq: data.faq || [],
      name: data.name,
      bedrooms: data.bedrooms,
      bathrooms: data.bathrooms,
      area: data.area,
      description: data.description,
      features: data.features || [],
      images: data.images || [],
      builder: data.builder || data.builder_name,
      possession: data.possession,
      rating: data.rating,
      legalClearance: data.legal_clearance,
      constructionQuality: data.construction_quality,
      waterSupply: data.water_supply,
      powerBackup: data.power_backup,
      parkingFacilities: data.parking_facilities,
      communityType: data.community_type,
      buildQuality: data.build_quality,
      investmentPotential: data.investment_potential,
      propertyAge: data.property_age,
      environmentalFeatures: data.environmental_features,
      views: data.views,
      noiseLevel: data.noise_level,
      connectivityAndTransit: data.connectivity_and_transit,
      medicalFacilities: data.medical_facilities,
      educationalInstitutions: data.educational_institutions,
      shoppingAndEntertainment: data.shopping_and_entertainment,
      specialFeatures: data.special_features || [],
      videoTour: data.video_tour,
      virtualTour: data.virtual_tour,
      siteVisitSchedule: data.site_visit_schedule,
      homeLoans: data.home_loans,
      maintenanceCharges: data.maintenance_charges,
      taxAndCharges: data.tax_and_charges,
      legalDocuments: data.legal_documents || [],
      floorPlans: data.floor_plans || [],
      masterPlan: data.master_plan,
      relaiRating: data.relai_rating,
      relaiReview: data.relai_review,
      discounts: data.discounts,
      bookingAmount: data.booking_amount,
      paymentSchedule: data.payment_schedule,
      minimumBudget: data.minimum_budget,
      maximumBudget: data.maximum_budget,
      configurationDetails: data.configuration_details,
      configurations: data.configurations,
      RERA_Number: data.rera_number || data.rera_number_legacy,
      ProjectName: data.project_name || data.project_name_legacy,
      BuilderName: data.builder_name,
      Area: data.area_legacy || data.area_name,
      AreaName: data.area_name,
      Possession_Date: data.possession_date_legacy || data.possession_date,
      Possession_date: data.possession_date_legacy || data.possession_date,
      Price_per_sft: data.price_per_sft || data.price_per_sqft,
      PriceSheet: data.price_sheet,
      google_place_location: data.google_place_location,
      google_place_name: data.google_place_name,
      google_place_address: data.google_place_address,
      google_place_rating: data.google_place_rating,
      google_place_user_ratings_total: data.google_place_user_ratings_total,
      GRID_Score: data.grid_score,
      connectivity_score: data.connectivity_score,
      amenities_score: data.amenities_score,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at)
      // Note: area is already defined above on line 739, no need to redefine
    } as unknown as IProperty;
  }

  private transformPropertyToUnifiedData(property: any): any {
    // Transform IProperty to unified_data_DataType_Raghu format
    // Note: This is a simplified mapping - you may need to adjust based on your exact needs
    return {
      rera_number: property.reraNumber || property.RERA_Number,
      projectname: property.projectName || property.ProjectName,
      buildername: property.builderName || property.BuilderName,
      baseprojectprice: property.price?.toString() || property.configurationDetails?.[0]?.baseProjectPrice?.toString(),
      projectbrochure: property.projectDocumentsLink,
      contact: property.builderContactInfo,
      projectlocation: property.location || property.Area,
      project_type: property.propertyType,
      buildingname: property.projectName,
      communitytype: property.communityType,
      total_land_area: property.areaSizeAcres?.toString(),
      number_of_towers: property.totalTowers?.toString(),
      number_of_floors: undefined, // Not in IProperty
      number_of_flats_per_floor: undefined,
      total_number_of_units: property.totalUnits?.toString(),
      project_launch_date: property.launchDate,
      possession_date: property.possessionDate || property.Possession_Date,
      construction_status: property.constructionStatus,
      open_space: undefined,
      carpet_area_percentage: undefined,
      floor_to_ceiling_height: undefined,
      price_per_sft: property.pricePerSqft?.toString() || property.Price_per_sft?.toString(),
      external_amenities: property.amenities?.join(', '),
      specification: property.specifications?.join(', '),
      powerbackup: property.powerBackup,
      no_of_passenger_lift: undefined,
      no_of_service_lift: undefined,
      visitor_parking: property.parkingFacilities,
      ground_vehicle_movement: undefined,
      bhk: property.bedrooms?.toString() || property.configurationDetails?.[0]?.type,
      facing: property.configurationDetails?.[0]?.facing,
      sqfeet: property.area?.toString() || property.configurationDetails?.[0]?.sizeRange?.toString(),
      sqyard: undefined,
      no_of_car_parkings: undefined,
      amount_for_extra_car_parking: undefined,
      home_loan: property.homeLoans,
      complaint_details: property.remarksComments,
      construction_material: property.constructionQuality,
      commission_percentage: undefined,
      what_is_there_price: undefined,
      what_is_relai_price: undefined,
      after_agreement_of_sale_what_is_payout_time_period: property.paymentSchedule,
      is_lead_registration_required_before_site_visit: undefined,
      turnaround_time_for_lead_acknowledgement: undefined,
      is_there_validity_period_for_registered_lead: undefined,
      validity_period_value: undefined,
      person_to_confirm_registration: undefined,
      notes_comments_on_lead_registration_workflow: property.description,
      accepted_modes_of_lead_registration: undefined,
      status: property.constructionStatus,
      useremail: undefined,
      poc_name: undefined,
      poc_contact: undefined,
      poc_role: undefined,
      createdat: property.createdAt?.toISOString() || new Date().toISOString(),
      updatedat: property.updatedAt?.toISOString() || new Date().toISOString(),
      verified: undefined,
      areaname: property.AreaName || property.Area,
      pricesheet_link: property.PriceSheet?.toString(),
      pricesheet_link_1: undefined,
      total_buildup_area: undefined,
      uds: undefined,
      fsi: undefined,
      main_door_height: undefined,
      available_banks_for_loan: property.loanApprovedBanks?.join(', '),
      floor_rise_charges: undefined,
      floor_rise_amount_per_floor: undefined,
      floor_rise_applicable_above_floor_no: undefined,
      facing_charges: undefined,
      preferential_location_charges: undefined,
      preferential_location_charges_conditions: undefined,
      project_status: property.constructionStatus,
      google_place_id: property.google_place_id,
      google_place_name: property.google_place_name,
      google_place_address: property.google_place_address,
      google_place_location: property.latitude && property.longitude 
        ? `${property.latitude},${property.longitude}` 
        : undefined,
      google_place_rating: property.google_place_rating?.toString(),
      google_place_user_ratings_total: property.google_place_user_ratings_total?.toString(),
      google_maps_location: property.latitude && property.longitude 
        ? `${property.latitude},${property.longitude}` 
        : undefined,
      google_place_raw_data: property.google_place_location ? JSON.stringify(property.google_place_location) : undefined,
      hospitals_count: undefined,
      shopping_malls_count: undefined,
      schools_count: undefined,
      restaurants_count: undefined,
      restaurants_above_4_stars_count: undefined,
      supermarkets_count: undefined,
      it_offices_count: undefined,
      metro_stations_count: undefined,
      railway_stations_count: undefined,
      nearest_hospitals: undefined,
      nearest_shopping_malls: undefined,
      nearest_schools: undefined,
      nearest_restaurants: undefined,
      high_rated_restaurants: undefined,
      nearest_supermarkets: undefined,
      nearest_it_offices: undefined,
      nearest_metro_station: undefined,
      nearest_railway_station: undefined,
      nearest_orr_access: undefined,
      connectivity_score: property.connectivity_score?.toString(),
      amenities_score: property.amenities_score?.toString(),
      amenities_raw_data: JSON.stringify({
        configurations: property.configurationDetails || [],
        images: property.images || []
      }),
      amenities_updated_at: new Date().toISOString(),
      mobile_google_map_url: undefined,
      "GRID_Score": property.GRID_Score?.toString(),
      isavailable: property.status === 'available' ? 'true' : undefined,
      configsoldoutstatus: undefined,
      city: undefined,
      state: undefined,
      cp: undefined
    };
  }

  // Legacy method - kept for compatibility
  private transformPropertyToSupabase(property: any): any {
    return this.transformPropertyToUnifiedData(property);
  }

  // Unused legacy method - kept for reference
  private transformPropertyToSupabaseLegacy(property: any): any {
    return {
      mongo_id: property._id || property.id,
      developer_name: property.developerName,
      rera_number: property.reraNumber || property.RERA_Number,
      project_name: property.projectName || property.ProjectName,
      construction_status: property.constructionStatus,
      property_type: property.propertyType,
      location: property.location || property.Area,
      possession_date: property.possessionDate || property.Possession_Date || property.Possession_date,
      is_gated_community: property.isGatedCommunity,
      total_units: property.totalUnits,
      area_size_acres: property.areaSizeAcres,
      min_size_sqft: property.minSizeSqft,
      max_size_sqft: property.maxSizeSqft,
      price_per_sqft: property.pricePerSqft || property.Price_per_sft,
      price_per_sqft_otp: property.pricePerSqftOTP,
      price: property.price,
      longitude: property.longitude,
      latitude: property.latitude,
      project_documents_link: property.projectDocumentsLink,
      source: property.source,
      builder_contact_info: property.builderContactInfo,
      listing_type: property.listingType,
      loan_approved_banks: property.loanApprovedBanks || [],
      nearby_locations: property.nearbyLocations || [],
      remarks_comments: property.remarksComments,
      amenities: property.amenities || [],
      faq: property.faq || [],
      name: property.name,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      area: property.area,
      description: property.description,
      features: property.features || [],
      images: property.images || [],
      builder: property.builder,
      builder_name: property.BuilderName || property.builderName,
      possession: property.possession,
      rating: property.rating,
      legal_clearance: property.legalClearance,
      construction_quality: property.constructionQuality,
      water_supply: property.waterSupply,
      power_backup: property.powerBackup,
      parking_facilities: property.parkingFacilities,
      community_type: property.communityType,
      build_quality: property.buildQuality,
      investment_potential: property.investmentPotential,
      property_age: property.propertyAge,
      environmental_features: property.environmentalFeatures,
      views: property.views,
      noise_level: property.noiseLevel,
      connectivity_and_transit: property.connectivityAndTransit,
      medical_facilities: property.medicalFacilities,
      educational_institutions: property.educationalInstitutions,
      shopping_and_entertainment: property.shoppingAndEntertainment,
      special_features: property.specialFeatures || [],
      video_tour: property.videoTour,
      virtual_tour: property.virtualTour,
      site_visit_schedule: property.siteVisitSchedule,
      home_loans: property.homeLoans,
      maintenance_charges: property.maintenanceCharges,
      tax_and_charges: property.taxAndCharges,
      legal_documents: property.legalDocuments || [],
      floor_plans: property.floorPlans || [],
      master_plan: property.masterPlan,
      relai_rating: property.relaiRating,
      relai_review: property.relaiReview,
      discounts: property.discounts,
      booking_amount: property.bookingAmount,
      payment_schedule: property.paymentSchedule,
      minimum_budget: property.minimumBudget,
      maximum_budget: property.maximumBudget,
      configuration_details: property.configurationDetails,
      configurations: property.configurations,
      area_name: property.AreaName || property.Area,
      price_per_sft: property.Price_per_sft || property.pricePerSqft,
      price_sheet: property.PriceSheet,
      google_place_location: property.google_place_location,
      google_place_name: property.google_place_name,
      google_place_address: property.google_place_address,
      google_place_rating: property.google_place_rating,
      google_place_user_ratings_total: property.google_place_user_ratings_total,
      grid_score: property.GRID_Score,
      connectivity_score: property.connectivity_score,
      amenities_score: property.amenities_score
    };
  }

  private transformPaymentTransactionFromSupabase(data: any): IPaymentTransaction {
    return {
      _id: data.id,
      id: data.id,
      transactionId: data.transaction_id,
      amount: data.amount,
      currency: data.currency || 'INR',
      status: data.status,
      paymentMethod: data.payment_method,
      paymentGateway: data.payment_gateway,
      gatewayTransactionId: data.gateway_transaction_id,
      orderId: data.order_id,
      productInfo: data.product_info,
      customerName: data.customer_name,
      customerEmail: data.customer_email,
      customerPhone: data.customer_phone,
      customerAddress: data.customer_address,
      hash: data.hash,
      txnid: data.transaction_id,
      mihpayid: data.mihpayid,
      mode: data.mode,
      bankRefNum: data.bank_ref_num,
      additionalCharges: data.additional_charges,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
      userEmail: data.customer_email || '',
      userName: data.customer_name || '',
      userPhone: data.customer_phone || '',
    } as unknown as IPaymentTransaction;
  }
}

// Export singleton instance
export const supabaseStorage = new SupabaseStorage();
