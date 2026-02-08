// Get DOM elements
const textInput = document.getElementById('textInput');
const saveBtn = document.getElementById('saveBtn');
const questionInput = document.getElementById('questionInput');
const searchBtn = document.getElementById('searchBtn');
const answerDiv = document.getElementById('answer');
const loadDocsBtn = document.getElementById('loadDocsBtn');
const documentsList = document.getElementById('documentsList');

// Save text function
saveBtn.addEventListener('click', async () => {
    const text = textInput.value.trim();
    if (!text) {
        alert('Please enter some text');
        return;
    }

    try {
        saveBtn.textContent = 'Saving...';
        const response = await fetch('/api/save-text', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text })
        });

        const result = await response.json();
        if (result.success) {
            textInput.value = '';
            alert('Text saved successfully!');
        } else {
            alert('Error saving text');
        }
    } catch (error) {
        alert('Error: ' + error.message);
    } finally {
        saveBtn.textContent = 'Save Text';
    }
});

// Search function
searchBtn.addEventListener('click', async () => {
    const question = questionInput.value.trim();
    if (!question) {
        alert('Please enter a question');
        return;
    }

    try {
        searchBtn.textContent = 'Searching...';
        answerDiv.textContent = 'Searching for answer...';
        
        const response = await fetch('/api/search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question })
        });

        const result = await response.json();
        if (result.success) {
            answerDiv.textContent = result.answer;
        } else {
            answerDiv.textContent = 'Error: ' + result.error;
        }
    } catch (error) {
        answerDiv.textContent = 'Error: ' + error.message;
    } finally {
        searchBtn.textContent = 'Search';
    }
});

// Load documents function
loadDocsBtn.addEventListener('click', async () => {
    try {
        loadDocsBtn.textContent = 'Loading...';
        const response = await fetch('/api/documents');
        const documents = await response.json();
        
        documentsList.innerHTML = '';
        documents.forEach(doc => {
            const docDiv = document.createElement('div');
            docDiv.className = 'document-item';
            docDiv.innerHTML = `
                <div class="document-content">${doc.content}</div>
                <div class="document-date">${new Date(doc.created_at).toLocaleString()}</div>
            `;
            documentsList.appendChild(docDiv);
        });
    } catch (error) {
        documentsList.innerHTML = '<div class="error">Error loading documents</div>';
    } finally {
        loadDocsBtn.textContent = 'Load Documents';
    }
});