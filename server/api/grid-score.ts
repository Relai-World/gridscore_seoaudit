import express, { Request, Response } from 'express';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import os from 'os';
import { randomUUID } from 'crypto';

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

    const tempFileId = randomUUID();
    const tempFilePath = path.join(os.tmpdir(), `grid_score_${tempFileId}.json`).replace(/\\/g, '/');

    // Execute Python script to calculate GRID score using V2 SQL Engine
    const serverDir = path.resolve(process.cwd(), 'server').replace(/\\/g, '/');
    const pythonProcess = spawn(pythonCmd, ['-c', `
import sys
import os
import json
import traceback

sys.path.append('${serverDir}')
result = {}

try:
    from grid_score_v2_sql_calculator import SupabaseGRIDScoreCalculatorV2
    calculator = SupabaseGRIDScoreCalculatorV2()
    project_data = calculator.get_project_by_name("${projectName.replace(/"/g, '\\"')}")

    if project_data:
        breakdown, g1, g2, g3 = calculator.calculate_scores_for_project(project_data, skip_gmaps=True)
        main_score = breakdown.get('eu_score')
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
except Exception as e:
    result = {
        "success": False,
        "error": "Internal Python error occurred"
    }

try:
    with open("${tempFilePath}", "w") as f:
        json.dump(result, f)
except:
    pass
`]);

    let output = '';
    let errorOutput = '';

    pythonProcess.stdout.on('data', (data) => {
      output += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    // Set timeout for Python execution
    const timeout = setTimeout(() => {
      try {
        pythonProcess.kill('SIGKILL');
      } catch (e) {
        console.error('Failed to kill python process:', e);
      }
      
      if (!res.headersSent) {
        res.status(408).json({ 
          error: 'GRID score calculation timeout',
          success: false 
        });
      }
    }, 30000); // 30 second timeout

    pythonProcess.on('close', async (code) => {
      clearTimeout(timeout);
      
      if (!res.headersSent) {
        if (code !== 0) {
          console.error('Python script error. Exit code:', code);
          console.error('Python stderr:', errorOutput);
          return res.status(500).json({ 
            error: 'Failed to calculate GRID score',
            success: false 
          });
        }

        try {
          if (!fs.existsSync(tempFilePath)) {
            throw new Error('Python script did not produce output file');
          }

          const rawJson = await fs.promises.readFile(tempFilePath, 'utf8');
          const result = JSON.parse(rawJson);
          
          // Cleanup
          await fs.promises.unlink(tempFilePath).catch(e => console.error('Error removing temp file:', e));

          if (!result.success) {
            return res.status(result.error === 'Property not found' ? 404 : 500).json({
              success: false,
              error: result.error || 'Unknown error occurred'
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
          console.error('Error parsing Python output file:', parseError);
          // Cleanup
          if (fs.existsSync(tempFilePath)) {
            await fs.promises.unlink(tempFilePath).catch(() => {});
          }
          res.status(500).json({ 
            error: 'Failed to parse GRID score result',
            success: false 
          });
        }
      }
    });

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
    
    const tempFileId = randomUUID();
    const tempFilePath = path.join(os.tmpdir(), `grid_scores_bulk_${tempFileId}.json`).replace(/\\/g, '/');

    // Execute Python script to calculate GRID scores for multiple properties using V2 SQL Engine
    const serverDir = path.resolve(process.cwd(), 'server').replace(/\\/g, '/');
    const pythonProcess = spawn(pythonCmd, ['-c', `
import sys
import json
import psycopg2.extras

sys.path.append('${serverDir}')
results = []
output_data = {"success": False, "properties": []}

try:
    from grid_score_v2_sql_calculator import SupabaseGRIDScoreCalculatorV2
    calculator = SupabaseGRIDScoreCalculatorV2()
    conn = calculator.get_connection()
    try:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute("SELECT * FROM unified_data_DataType_Raghu WHERE city = 'Hyderabad' ORDER BY id ASC LIMIT %s", (int("${limit}"),))
            rows = cur.fetchall()
            for row in rows:
                row_dict = dict(row)
                bd, g1, g2, g3 = calculator.calculate_scores_for_project(row_dict, skip_gmaps=True)
                main_score = bd.get('eu_score')
                if g1['status'] == "FAIL" or g2['status'] == "FAIL":
                    main_score = None
                results.append({
                    "rera_number": row_dict.get('rera_number'),
                    "project_name": row_dict.get('projectname'),
                    "grid_score": main_score,
                    "breakdown": bd
                })
        output_data = {"success": True, "properties": results}
    finally:
        conn.close()
except Exception as e:
    output_data = {"success": False, "error": "Internal Python error occurred"}

try:
    with open("${tempFilePath}", "w") as f:
        json.dump(output_data, f, default=str)
except:
    pass
`]);

    let errorOutput = '';

    pythonProcess.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    // Set timeout for Python execution
    const timeout = setTimeout(() => {
      try {
        pythonProcess.kill('SIGKILL');
      } catch (e) {
        console.error('Failed to kill python process:', e);
      }
      if (!res.headersSent) {
        res.status(408).json({ 
          error: 'Bulk GRID score calculation timeout',
          success: false 
        });
      }
    }, 60000); // 60 second timeout for bulk operations

    pythonProcess.on('close', async (code) => {
      clearTimeout(timeout);
      
      if (!res.headersSent) {
        if (code !== 0) {
          console.error('Python script error in bulk scores. Exit code:', code);
          console.error('Python stderr:', errorOutput);
          return res.status(500).json({ 
            error: 'Failed to calculate bulk GRID scores',
            success: false 
          });
        }

        try {
          if (!fs.existsSync(tempFilePath)) {
            throw new Error('Python script did not produce output file');
          }

          const rawJson = await fs.promises.readFile(tempFilePath, 'utf8');
          const result = JSON.parse(rawJson);
          
          // Cleanup
          await fs.promises.unlink(tempFilePath).catch(e => console.error('Error removing temp file:', e));

          if (!result.success) {
            return res.status(500).json({
              success: false,
              error: result.error || 'Unknown error occurred'
            });
          }

          res.json({
            success: true,
            properties: result.properties,
            count: result.properties.length,
            timestamp: new Date().toISOString()
          });
        } catch (parseError) {
          console.error('Error parsing Python output file in bulk:', parseError);
          // Cleanup
          if (fs.existsSync(tempFilePath)) {
            await fs.promises.unlink(tempFilePath).catch(() => {});
          }
          res.status(500).json({ 
            error: 'Failed to parse bulk GRID scores result',
            success: false 
          });
        }
      }
    });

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
    
    const tempFileId = randomUUID();
    const tempFilePath = path.join(os.tmpdir(), `grid_scores_update_${tempFileId}.json`).replace(/\\/g, '/');

    // Execute Python script to update GRID scores in database using V2 SQL Engine
    const serverDir = path.resolve(process.cwd(), 'server').replace(/\\/g, '/');
    const pythonProcess = spawn(pythonCmd, ['-c', `
import sys
import json
import psycopg2.extras

sys.path.append('${serverDir}')
success = False
output_data = {"success": False}

try:
    from grid_score_v2_sql_calculator import SupabaseGRIDScoreCalculatorV2
    calculator = SupabaseGRIDScoreCalculatorV2()
    conn = calculator.get_connection()
    try:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute("SELECT rera_number FROM unified_data_DataType_Raghu WHERE city = 'Hyderabad' ORDER BY id ASC LIMIT %s", (int("${limit}"),))
            rows = cur.fetchall()
            for row in rows:
                rera = row.get('rera_number')
                if rera:
                    calculator.update_project_in_db(rera, skip_gmaps=True)
            success = True
            output_data = {"success": True, "limit": ${limit}}
    finally:
        conn.close()
except Exception as e:
    output_data = {"success": False, "error": "Internal Python error occurred"}

try:
    with open("${tempFilePath}", "w") as f:
        json.dump(output_data, f)
except:
    pass
`]);

    let errorOutput = '';

    pythonProcess.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    // Set timeout for Python execution (longer for database updates)
    const timeout = setTimeout(() => {
      try {
        pythonProcess.kill('SIGKILL');
      } catch (e) {
        console.error('Failed to kill python process:', e);
      }
      if (!res.headersSent) {
        res.status(408).json({ 
          error: 'Database update timeout',
          success: false 
        });
      }
    }, 120000); // 2 minute timeout for database updates

    pythonProcess.on('close', async (code) => {
      clearTimeout(timeout);
      
      if (!res.headersSent) {
        if (code !== 0) {
          console.error('Python script error in db update. Exit code:', code);
          console.error('Python stderr:', errorOutput);
          return res.status(500).json({ 
            error: 'Failed to update GRID scores in database',
            success: false 
          });
        }

        try {
          if (!fs.existsSync(tempFilePath)) {
            throw new Error('Python script did not produce output file');
          }

          const rawJson = await fs.promises.readFile(tempFilePath, 'utf8');
          const result = JSON.parse(rawJson);
          
          // Cleanup
          await fs.promises.unlink(tempFilePath).catch(e => console.error('Error removing temp file:', e));

          res.json({
            success: result.success,
            message: result.success ? 'GRID scores updated successfully' : 'Failed to update GRID scores',
            limit: result.limit || limit,
            timestamp: new Date().toISOString(),
            error: result.error
          });
        } catch (parseError) {
          console.error('Error parsing Python output file in db update:', parseError);
          // Cleanup
          if (fs.existsSync(tempFilePath)) {
            await fs.promises.unlink(tempFilePath).catch(() => {});
          }
          res.status(500).json({ 
            error: 'Failed to parse update result',
            success: false 
          });
        }
      }
    });

  } catch (error) {
    console.error('Error updating GRID scores:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      success: false 
    });
  }
};

export default router;