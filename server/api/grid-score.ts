import express, { Request, Response } from 'express';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();
const pythonCmd = process.platform === 'win32' ? 'python' : 'python3';

/**
 * Calculate GRID Score for a specific property
 */
export const getPropertyGridScoreHandler = async (req: Request, res: Response) => {
  try {
    const { projectName } = req.params;
    
    if (!projectName) {
      return res.status(400).json({ 
        error: 'Property name is required',
        success: false 
      });
    }

    // Execute Python script to calculate GRID score using V2 SQL Engine
    const serverDir = path.resolve(process.cwd(), 'server').replace(/\\/g, '/');
    const pythonProcess = spawn(pythonCmd, ['-c', `
import sys
sys.path.append('${serverDir}')
from grid_score_v2_sql_calculator import SupabaseGRIDScoreCalculatorV2
import json

calculator = SupabaseGRIDScoreCalculatorV2()
project_data = calculator.get_project_by_name("${projectName.replace(/"/g, '\\"')}")

if project_data:
    breakdown, g1, g2, g3 = calculator.calculate_scores_for_project(project_data, skip_gmaps=True)
    main_score = breakdown['eu_score']
    if g1['status'] == "FAIL" or g2['status'] == "FAIL":
        main_score = None
    result = {
        "success": True,
        "grid_score": main_score,
        "breakdown": breakdown,
        "property_name": project_data.get('projectname')
    }
else:
    result = {
        "success": False,
        "error": "Property not found"
    }

print(json.dumps(result))
`]);

    let output = '';
    let errorOutput = '';

    pythonProcess.stdout.on('data', (data) => {
      output += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    pythonProcess.on('close', (code) => {
      clearTimeout(timeout);
      
      if (!res.headersSent) {
        if (code !== 0) {
          console.error('Python script error:', errorOutput);
          return res.status(500).json({ 
            error: 'Failed to calculate GRID score',
            details: errorOutput,
            success: false 
          });
        }

        try {
          // Extract JSON from output (ignore print statements)
          const lines = output.trim().split('\n');
          const jsonLine = lines.find(line => line.startsWith('{'));
          
          if (!jsonLine) {
            throw new Error('No valid JSON output found');
          }

          const result = JSON.parse(jsonLine);
          
          if (!result.success) {
            return res.status(404).json({
              success: false,
              error: result.error || 'Property not found'
            });
          }

          res.json({
            success: true,
            property_name: result.property_name,
            grid_score: result.grid_score,
            breakdown: result.breakdown,
            timestamp: new Date().toISOString()
          });
        } catch (parseError) {
          console.error('Error parsing Python output:', parseError);
          console.log('Raw output:', output);
          res.status(500).json({ 
            error: 'Failed to parse GRID score result',
            success: false 
          });
        }
      }
    });

    // Set timeout for Python execution
    const timeout = setTimeout(() => {
      pythonProcess.kill();
      if (!res.headersSent) {
        res.status(408).json({ 
          error: 'GRID score calculation timeout',
          success: false 
        });
      }
    }, 30000); // 30 second timeout


  } catch (error) {
    console.error('Error calculating GRID score:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      success: false 
    });
  }
};

/**
 * Calculate GRID Scores for multiple properties
 */
export const getBulkGridScoresHandler = async (req: Request, res: Response) => {
  try {
    const { limit = 10 } = req.query;
    
    // Execute Python script to calculate GRID scores for multiple properties using V2 SQL Engine
    const serverDir = path.resolve(process.cwd(), 'server').replace(/\\/g, '/');
    const pythonProcess = spawn(pythonCmd, ['-c', `
import sys
sys.path.append('${serverDir}')
from grid_score_v2_sql_calculator import SupabaseGRIDScoreCalculatorV2
import json
import psycopg2.extras

calculator = SupabaseGRIDScoreCalculatorV2()
conn = calculator.get_connection()
results = []
try:
    with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
        cur.execute("SELECT * FROM unified_data_DataType_Raghu WHERE city = 'Hyderabad' ORDER BY id ASC LIMIT %s", (int("${limit}"),))
        rows = cur.fetchall()
        for row in rows:
            row_dict = dict(row)
            bd, g1, g2, g3 = calculator.calculate_scores_for_project(row_dict, skip_gmaps=True)
            main_score = bd['eu_score']
            if g1['status'] == "FAIL" or g2['status'] == "FAIL":
                main_score = None
            results.append({
                "rera_number": row_dict.get('rera_number'),
                "project_name": row_dict.get('projectname'),
                "grid_score": main_score,
                "breakdown": bd
            })
finally:
    conn.close()

print(json.dumps(results, default=str))
`]);

    let output = '';
    let errorOutput = '';

    pythonProcess.stdout.on('data', (data) => {
      output += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    pythonProcess.on('close', (code) => {
      if (code !== 0) {
        console.error('Python script error:', errorOutput);
        return res.status(500).json({ 
          error: 'Failed to calculate bulk GRID scores',
          details: errorOutput,
          success: false 
        });
      }

      try {
        // Extract JSON from output (ignore print statements)
        const lines = output.trim().split('\n');
        const jsonLine = lines.find(line => line.startsWith('['));
        
        if (!jsonLine) {
          throw new Error('No valid JSON output found');
        }

        const results = JSON.parse(jsonLine);
        
        res.json({
          success: true,
          properties: results,
          count: results.length,
          timestamp: new Date().toISOString()
        });
      } catch (parseError) {
        console.error('Error parsing Python output:', parseError);
        console.log('Raw output:', output);
        res.status(500).json({ 
          error: 'Failed to parse bulk GRID scores result',
          success: false 
        });
      }
    });

    // Set timeout for Python execution
    setTimeout(() => {
      pythonProcess.kill();
      res.status(408).json({ 
        error: 'Bulk GRID score calculation timeout',
        success: false 
      });
    }, 60000); // 60 second timeout for bulk operations

  } catch (error) {
    console.error('Error calculating bulk GRID scores:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      success: false 
    });
  }
};

/**
 * Update GRID Scores in database
 */
export const updateGridScoresInDbHandler = async (req: Request, res: Response) => {
  try {
    const { limit = 50 } = req.body;
    
    // Execute Python script to update GRID scores in database using V2 SQL Engine
    const serverDir = path.resolve(process.cwd(), 'server').replace(/\\/g, '/');
    const pythonProcess = spawn(pythonCmd, ['-c', `
import sys
sys.path.append('${serverDir}')
from grid_score_v2_sql_calculator import SupabaseGRIDScoreCalculatorV2
import json
import psycopg2.extras

calculator = SupabaseGRIDScoreCalculatorV2()
conn = calculator.get_connection()
success = False
try:
    with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
        cur.execute("SELECT rera_number FROM unified_data_DataType_Raghu WHERE city = 'Hyderabad' ORDER BY id ASC LIMIT %s", (int("${limit}"),))
        rows = cur.fetchall()
        for row in rows:
            rera = row.get('rera_number')
            if rera:
                calculator.update_project_in_db(rera, skip_gmaps=True)
        success = True
except Exception as e:
    print(f"Error: {e}", file=sys.stderr)
finally:
    conn.close()

result = {
    "success": success,
    "limit": ${limit}
}

print(json.dumps(result))
`]);

    let output = '';
    let errorOutput = '';

    pythonProcess.stdout.on('data', (data) => {
      output += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    pythonProcess.on('close', (code) => {
      if (code !== 0) {
        console.error('Python script error:', errorOutput);
        return res.status(500).json({ 
          error: 'Failed to update GRID scores in database',
          details: errorOutput,
          success: false 
        });
      }

      try {
        // Extract JSON from output (ignore print statements)
        const lines = output.trim().split('\n');
        const jsonLine = lines.find(line => line.startsWith('{'));
        
        if (!jsonLine) {
          throw new Error('No valid JSON output found');
        }

        const result = JSON.parse(jsonLine);
        
        res.json({
          success: result.success,
          message: result.success ? 'GRID scores updated successfully' : 'Failed to update GRID scores',
          limit: result.limit,
          timestamp: new Date().toISOString()
        });
      } catch (parseError) {
        console.error('Error parsing Python output:', parseError);
        console.log('Raw output:', output);
        res.status(500).json({ 
          error: 'Failed to parse update result',
          success: false 
        });
      }
    });

    // Set timeout for Python execution (longer for database updates)
    setTimeout(() => {
      pythonProcess.kill();
      res.status(408).json({ 
        error: 'Database update timeout',
        success: false 
      });
    }, 120000); // 2 minute timeout for database updates

  } catch (error) {
    console.error('Error updating GRID scores:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      success: false 
    });
  }
};

export default router;