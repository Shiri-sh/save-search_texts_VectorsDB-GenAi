const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const path = require('path');
require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');

const app = express();
const port = process.env.PORT || 3000;

// Setup middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Database connection
const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});

// Create Gemini AI client
const genAI = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// Function to create embedding
async function createEmbedding(text) {
    try {
        const result = await genAI.models.embedContent({
            model: 'text-embedding-004',
            contents: text
        });
        return result.embeddings[0].values;
    } catch (error) {
        console.error('Error creating embedding:', error);
        throw error;
    }
}

// Route to save text
app.post('/api/save-text', async (req, res) => {
    try {
        const { text } = req.body;
        
        if (!text) {
            return res.status(400).json({ error: 'Text required' });
        }

        // Create embedding
        const embedding = await createEmbedding(text);
        
        // Save to database
        const result = await pool.query(
            'INSERT INTO documents (content, embedding) VALUES ($1, $2) RETURNING id',
            [text, JSON.stringify(embedding)]
        );

        res.json({ 
            success: true, 
            id: result.rows[0].id,
            message: 'Text saved successfully'
        });
    } catch (error) {
        console.error('Error saving text:', error);
        res.status(500).json({ error: 'Error saving text' });
    }
});
// Route for search and AI response
app.post('/api/search', async (req, res) => {
    try {
        const { question } = req.body;
        
        if (!question) {
            return res.status(400).json({ error: 'Question required' });
        }

        // Create embedding for question
        const questionEmbedding = await createEmbedding(question);
        
        // Search similar documents
        const searchResult = await pool.query(`
            SELECT content, 
                   embedding <-> $1::vector as distance
            FROM documents 
            WHERE embedding IS NOT NULL
            ORDER BY embedding <-> $1::vector
            LIMIT 3
        `, [JSON.stringify(questionEmbedding)]);

        // Prepare context for AI
        const context = searchResult.rows
            .map(row => row.content)
            .join('\n\n');

        // Get response from Gemini
        const prompt = `Based on the following information, answer the question: "${question}"
        
        Relevant information:
        ${context}`;

        const aiResponse = await genAI.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt
        });

        const answer = aiResponse.candidates[0].content.parts[0].text;

        res.json({
            success: true,
            answer: answer,
            sources: searchResult.rows.length
        });
    } catch (error) {
        console.error('Error in search:', error);
        res.status(500).json({ error: 'Search error' });
    }
});
// Route to get all documents
app.get('/api/documents', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, content, created_at FROM documents ORDER BY created_at DESC'
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error getting documents:', error);
        res.status(500).json({ error: 'Error getting documents' });
    }
});

// Main route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(port, () => {
    console.log(`Server running on port ${port}`);
    console.log(`Open browser at: http://localhost:${port}`);
});
