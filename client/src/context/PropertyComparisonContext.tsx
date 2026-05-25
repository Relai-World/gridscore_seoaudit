import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useToast } from "@/hooks/use-toast";

// Define the property type for comparison based on what we see in PropertyComparisonTable
export interface ComparisonProperty {
    id: string | number;
    _id?: string;
    ProjectName?: string;
    projectName?: string;
    name?: string;
    BuilderName?: string;
    builderName?: string;
    DeveloperName?: string;
    developerName?: string;
    Location?: string;
    location?: string;
    Area?: string;
    AreaName?: string;
    PropertyType?: string;
    propertyType?: string;
    Configurations?: any;
    configurations?: any;
    minSizeSqft?: number;
    maxSizeSqft?: number;
    pricePerSqft?: number;
    PriceSheet?: any;
    Price_per_sft?: number;
    price_per_sft?: number;
    minimumBudget?: number;
    maximumBudget?: number;
    price?: number;
    BaseProjectPrice?: number;
    Possession_Date?: string;
    Possession_date?: string;
    possessionDate?: string;
    RERA_Number?: string;
    reraNumber?: string;
    GRID_Score?: number | string;
    gridScore?: number | string;
    images?: string[];
    [key: string]: any; // Allow other properties
}

interface PropertyComparisonContextType {
    selectedProperties: ComparisonProperty[];
    addToCompare: (property: ComparisonProperty) => void;
    removeFromCompare: (propertyId: string | number) => void;
    isInCompare: (propertyId: string | number) => boolean;
    clearComparison: () => void;
    isOverlayOpen: boolean;
    openOverlay: () => void;
    closeOverlay: () => void;
    toggleOverlay: () => void;
}

const PropertyComparisonContext = createContext<PropertyComparisonContextType | undefined>(undefined);

export const PropertyComparisonProvider = ({ children }: { children: ReactNode }) => {
    const [selectedProperties, setSelectedProperties] = useState<ComparisonProperty[]>([]);
    const [isOverlayOpen, setIsOverlayOpen] = useState(false);
    const { toast } = useToast();

    // Load from localStorage on mount
    useEffect(() => {
        try {
            const stored = localStorage.getItem('relai_compare_properties');
            if (stored) {
                setSelectedProperties(JSON.parse(stored));
            }
        } catch (error) {
            console.error("Failed to load comparison properties from localStorage", error);
        }
    }, []);

    // Save to localStorage whenever selectedProperties changes
    useEffect(() => {
        try {
            localStorage.setItem('relai_compare_properties', JSON.stringify(selectedProperties));
        } catch (error) {
            console.error("Failed to save comparison properties to localStorage", error);
        }
    }, [selectedProperties]);

    const openOverlay = () => setIsOverlayOpen(true);
    const closeOverlay = () => setIsOverlayOpen(false);
    const toggleOverlay = () => setIsOverlayOpen(prev => !prev);

    const addToCompare = (property: ComparisonProperty) => {
        if (selectedProperties.length >= 3) {
            toast({
                title: "Comparison Limit Reached",
                description: "You can compare up to 3 properties at a time.",
                variant: "destructive",
            });
            openOverlay(); // Open overlay even if limited to show current selection
            return;
        }

        // Check if already added
        const propId = property.id || property._id;
        if (isInCompare(propId!)) {
            toast({
                title: "Already Added",
                description: "This property is already in your comparison list.",
                duration: 1500,
            });
            openOverlay(); // Open overlay to show it
            return;
        }

        setSelectedProperties(prev => [...prev, property]);
        setIsOverlayOpen(true); // Open overlay on successful add
        toast({
            title: "Added to Compare",
            description: `${property.ProjectName || property.projectName || 'Property'} has been added to comparison.`,
            duration: 1500,
        });
    };

    const removeFromCompare = (propertyId: string | number) => {
        setSelectedProperties(prev => prev.filter(p => (p.id || p._id) !== propertyId));
    };

    const isInCompare = (propertyId: string | number) => {
        return selectedProperties.some(p => (p.id || p._id) === propertyId);
    };

    const clearComparison = () => {
        setSelectedProperties([]);
    };

    return (
        <PropertyComparisonContext.Provider value={{
            selectedProperties,
            addToCompare,
            removeFromCompare,
            isInCompare,
            clearComparison,
            isOverlayOpen,
            openOverlay,
            closeOverlay,
            toggleOverlay
        }}>
            {children}
        </PropertyComparisonContext.Provider>
    );
};

export const usePropertyComparison = () => {
    const context = useContext(PropertyComparisonContext);
    if (context === undefined) {
        throw new Error('usePropertyComparison must be used within a PropertyComparisonProvider');
    }
    return context;
};