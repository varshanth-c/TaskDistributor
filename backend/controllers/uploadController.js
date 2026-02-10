const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const xlsx = require('xlsx'); // Import the new library
const Agent = require('../models/Agent');
const Lead = require('../models/Lead');

// Helper: Parse CSV wrapped in a Promise (to make it async/await compatible)
const parseCSV = (filePath) => {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', (error) => reject(error));
  });
};

// Helper: Parse Excel (XLSX/XLS)
const parseExcel = (filePath) => {
  const workbook = xlsx.readFile(filePath);
  const sheetName = workbook.SheetNames[0]; // Read first sheet
  const sheet = workbook.Sheets[sheetName];
  return xlsx.utils.sheet_to_json(sheet); // Convert to JSON array
};

const uploadCSV = async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Please upload a file' });

  const filePath = req.file.path;
  const ext = path.extname(req.file.originalname).toLowerCase();
  
  let results = [];

  try {
    // --- 1. PARSE FILE BASED ON EXTENSION ---
    if (ext === '.csv') {
      results = await parseCSV(filePath);
    } else if (ext === '.xlsx' || ext === '.xls') {
      results = parseExcel(filePath);
    } else {
      fs.unlinkSync(filePath);
      return res.status(400).json({ message: 'Unsupported file format. Use CSV or Excel.' });
    }

    // --- 2. VALIDATE HEADERS ---
    const REQUIRED_HEADERS = ['FirstName', 'Phone', 'Notes'];
    
    if (results.length === 0) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ message: 'File is empty.' });
    }

    // Get headers from the first row
    const fileHeaders = Object.keys(results[0]);
    const missingHeaders = REQUIRED_HEADERS.filter(h => !fileHeaders.includes(h));

    if (missingHeaders.length > 0) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ 
        message: `Invalid Headers! Missing: ${missingHeaders.join(', ')}. Expected: FirstName, Phone, Notes` 
      });
    }

    // --- 3. CHECK AGENTS ---
    const agents = await Agent.find({ createdBy: req.user._id });
    if (agents.length === 0) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ message: 'No agents found. Create agents first.' });
    }

    // --- 4. DISTRIBUTION LOGIC ---
    const distributedLeads = [];
    const agentCount = agents.length;

    results.forEach((row, index) => {
      const agentIndex = index % agentCount; 
      
      // Ensure we have data before pushing
      if(row.FirstName && row.Phone) {
        distributedLeads.push({
          firstName: row.FirstName,
          phone: String(row.Phone), // Ensure phone is stored as string
          notes: row.Notes || '',
          assignedTo: agents[agentIndex]._id,
        });
      }
    });

    await Lead.insertMany(distributedLeads);
    
    // Clean up file
    fs.unlinkSync(filePath); 

    res.json({ 
      message: 'File processed successfully', 
      totalLeads: results.length,
      leadsCreated: distributedLeads.length 
    });

  } catch (error) {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    res.status(500).json({ message: 'Error processing file: ' + error.message });
  }
};

module.exports = { uploadCSV };