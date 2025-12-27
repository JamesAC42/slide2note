document.addEventListener('DOMContentLoaded', () => {
    const themeToggle = document.getElementById('theme-toggle');
    const html = document.documentElement;
    const dropZone = document.getElementById('drop-zone');
    const loading = document.getElementById('loading');
    const resultContainer = document.getElementById('result-container');
    const notesContent = document.getElementById('notes-content');
    const copyBtn = document.getElementById('copy-btn');
    const statusText = document.getElementById('status-text');

    let isProcessing = false;
    let currentMarkdown = '';

    // Theme toggle
    const savedTheme = localStorage.getItem('theme') || 'dark';
    html.setAttribute('data-theme', savedTheme);

    themeToggle.addEventListener('click', () => {
        const currentTheme = html.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        html.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    });

    // Clipboard paste handling
    window.addEventListener('paste', async (e) => {
        if (isProcessing) return;

        const items = (e.clipboardData || e.originalEvent.clipboardData).items;
        let imageFound = false;
        
        for (const item of items) {
            if (item.type.indexOf('image') !== -1) {
                imageFound = true;
                const file = item.getAsFile();
                const reader = new FileReader();
                reader.onload = async (event) => {
                    const base64Image = event.target.result;
                    await generateNotes(base64Image);
                };
                reader.readAsDataURL(file);
                break;
            }
        }

        if (!imageFound) {
            showTemporaryStatus('No image found in clipboard');
        }
    });

    async function generateNotes(imageData) {
        setProcessing(true);
        try {
            const response = await fetch('/api/generate-notes', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ image: imageData }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Server error');
            }

            const data = await response.json();
            displayNotes(data.notes);
        } catch (error) {
            console.error('Error:', error);
            showTemporaryStatus(error.message || 'Error generating notes');
            setProcessing(false);
        }
    }

    function setProcessing(processing) {
        isProcessing = processing;
        if (processing) {
            dropZone.classList.add('hidden');
            resultContainer.classList.add('hidden');
            loading.classList.remove('hidden');
            statusText.textContent = 'Analyzing slide...';
        } else {
            loading.classList.add('hidden');
        }
    }

    function displayNotes(markdown) {
        setProcessing(false);
        resultContainer.classList.remove('hidden');
        currentMarkdown = markdown;
        
        // Use marked to parse the full markdown while preserving structure and indentation
        notesContent.innerHTML = marked.parse(markdown);
        showTemporaryStatus('Notes generated');
    }

    function showTemporaryStatus(message) {
        const originalStatus = statusText.textContent;
        statusText.textContent = message;
        setTimeout(() => {
            if (!isProcessing) {
                statusText.textContent = 'Ready';
            }
        }, 3000);
    }

    copyBtn.addEventListener('click', () => {
        if (!currentMarkdown) return;

        navigator.clipboard.writeText(currentMarkdown).then(() => {
            const originalText = copyBtn.textContent;
            copyBtn.textContent = 'Copied!';
            copyBtn.classList.add('success');
            setTimeout(() => {
                copyBtn.textContent = originalText;
                copyBtn.classList.remove('success');
            }, 2000);
        }).catch(err => {
            console.error('Failed to copy:', err);
        });
    });

    // Keyboard shortcuts hint
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
            dropZone.classList.add('active');
            setTimeout(() => dropZone.classList.remove('active'), 150);
        }
    });
});

