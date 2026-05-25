import { Request, Response } from 'express';
import { supabaseUnifiedStorage } from '../supabase-unified-storage';

export async function getPropertyStatsHandler(req: Request, res: Response) {
    try {
        const stats = await supabaseUnifiedStorage.getPropertyStatistics();
        res.json(stats);
    } catch (error) {
        console.error('Error in getPropertyStatsHandler:', error);
        res.status(500).json({
            error: 'Failed to fetch property statistics',
            details: error instanceof Error ? error.message : 'Unknown error'
        });
    }
}
