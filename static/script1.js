const API_BASE_URL = 'http://localhost:5000/api';

// DOM Elements
const generateBtn = document.getElementById('generateBtn');
const eavesdropBtn = document.getElementById('eavesdropBtn');
const clearBtn = document.getElementById('clearBtn');
const numPairsInput = document.getElementById('numPairs');
const statusBox = document.getElementById('status');
const bellContent = document.getElementById('bellContent');
const keyContent = document.getElementById('keyContent');
const securityContent = document.getElementById('securityContent');
const visualizationContent = document.getElementById('visualizationContent');

// Event Listeners
generateBtn.addEventListener('click', () => handleGenerateKey(false));
eavesdropBtn.addEventListener('click', () => handleGenerateKey(true));
clearBtn.addEventListener('click', clearResults);

// Main function to generate key
async function handleGenerateKey(eavesdropping) {
    const numPairs = parseInt(numPairsInput.value);
    
    if (!numPairs || numPairs < 10) {
        showStatus('Please enter a valid number of pairs (min 10)', 'error');
        return;
    }
    
    // Disable buttons during request
    setButtonsEnabled(false);
    
    // Show loading
    showStatus('Generating quantum entangled pairs...', 'info');
    showLoading();
    
    try {
        const endpoint = eavesdropping ? '/api/eavesdrop' : '/api/generate-key';
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                num_pairs: numPairs,
                eavesdropping: eavesdropping
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            displayResults(data, eavesdropping);
            showStatus(
                eavesdropping 
                    ? 'Eavesdropping simulation complete!' 
                    : 'Key generated successfully!',
                'success'
            );
        } else {
            throw new Error(data.error || 'Unknown error');
        }
    } catch (error) {
        showStatus(`Error: ${error.message}`, 'error');
        console.error('Error:', error);
    } finally {
        setButtonsEnabled(true);
    }
}

// Display results
function displayResults(data, isEavesdropping) {
    // Display Bell Test Results
    displayBellTest(data);
    
    // Display Generated Key
    displayKey(data);
    
    // Display Security Analysis
    displaySecurity(data, isEavesdropping);
    
    // Display Quantum Visualization
    displayVisualization(data);
}

// Display Bell Test Results
function displayBellTest(data) {
    const isSecure = data.is_secure;
    const chshParam = data.chsh_parameter;
    
    const bellHtml = `
        <div class="chsh-parameter ${isSecure ? 'secure' : 'compromised'}">
            S = ${chshParam}
        </div>
        <p><strong>Interpretation:</strong></p>
        <ul style="list-style-position: inside; padding-left: 10px;">
            <li>S > 2: Bell inequality violated ✓</li>
            <li>S ≤ 2: Classical correlation, possible eavesdropping ✗</li>
            <li>Theoretical maximum: 2.828...</li>
        </ul>
        <div style="margin-top: 15px; padding: 15px; background: ${isSecure ? '#d4edda' : '#f8d7da'}; border-radius: 8px;">
            <strong>${data.message}</strong>
        </div>
    `;
    
    bellContent.innerHTML = bellHtml;
}

// Display Generated Key
function displayKey(data) {
    const keyArray = data.sifted_key || [];
    const keyString = keyArray.join('');
    
    const statsHtml = `
        <div class="stats">
            <div class="stat-item">
                <div class="stat-value">${data.num_pairs}</div>
                <div class="stat-label">Pairs Generated</div>
            </div>
            <div class="stat-item">
                <div class="stat-value">${data.matching_bases || 0}</div>
                <div class="stat-label">Matching Bases</div>
            </div>
            <div class="stat-item">
                <div class="stat-value">${data.key_length}</div>
                <div class="stat-label">Key Length</div>
            </div>
        </div>
        <div class="key-display">
            ${keyString || 'No key bits to display'}
        </div>
        <p style="margin-top: 10px; font-size: 0.9em; color: #6c757d;">
            <strong>Note:</strong> Only bits measured in the same basis are kept
        </p>
    `;
    
    keyContent.innerHTML = statsHtml;
}

// Display Security Analysis
function displaySecurity(data, isEavesdropping) {
    const isSecure = data.is_secure;
    const chshParam = data.chsh_parameter;
    
    let securityHtml = '';
    
    if (isEavesdropping) {
        securityHtml = `
            <div style="padding: 15px; background: #fff3cd; border-left: 4px solid #ffc107; border-radius: 5px; margin-bottom: 15px;">
                <strong>⚠️ Eavesdropping Simulation</strong><br>
                Eve attempted to intercept and measure the entangled qubits
            </div>
        `;
    }
    
    securityHtml += `
        <div style="margin: 15px 0;">
            <strong>Security Status:</strong>
            <div style="padding: 15px; background: ${isSecure ? '#d4edda' : '#f8d7da'}; 
                        border-radius: 8px; margin-top: 10px; text-align: center;">
                <div style="font-size: 1.5em; margin-bottom: 5px;">
                    ${isSecure ? '🔒 SECURE' : '⚠️ COMPROMISED'}
                </div>
                ${data.message}
            </div>
        </div>
        
        <div style="margin-top: 20px;">
            <strong>Bell Inequality Analysis:</strong>
            <ul style="list-style-position: inside; padding: 10px 0;">
                <li>Classical upper bound: |S| ≤ 2</li>
                <li>Quantum upper bound: |S| ≤ 2√2 ≈ 2.828</li>
                <li>Measured value: S = ${chshParam}</li>
                <li>Violation: ${isSecure ? '✓ Yes' : '✗ No'}</li>
            </ul>
        </div>
        
        <div style="margin-top: 20px; padding: 15px; background: #e7f3ff; border-radius: 8px;">
            <strong>How it works:</strong>
            <p style="margin-top: 10px; font-size: 0.9em;">
                Entangled particles must violate Bell's inequality. 
                If an eavesdropper (Eve) intercepts the qubits, she destroys the entanglement, 
                and the measured correlation will satisfy Bell's inequality (S ≤ 2).
            </p>
        </div>
    `;
    
    securityContent.innerHTML = securityHtml;
}

// Display Quantum Visualization
function displayVisualization(data) {
    const aliceBits = data.alice_bits || [];
    const bobBits = data.bob_bits || [];
    
    let html = '<p style="margin-bottom: 15px;">Sample qubit measurements:</p>';
    
    html += '<div class="quantum-state">';
    
    // Display first 20 qubits (Alice and Bob)
    const sampleSize = Math.min(20, aliceBits.length);
    for (let i = 0; i < sampleSize; i++) {
        const alice = aliceBits[i];
        const bob = bobBits[i];
        
        html += `
            <div class="qubit">
                <div class="qubit-value">${alice?.bit ?? '-'}</div>
                <div class="qubit-basis">Alice: ${alice?.basis ?? '-'}</div>
            </div>
            <div class="qubit">
                <div class="qubit-value">${bob?.bit ?? '-'}</div>
                <div class="qubit-basis">Bob: ${bob?.basis ?? '-'}</div>
            </div>
        `;
    }
    
    html += '</div>';
    
    html += '<p style="margin-top: 15px; font-size: 0.9em; color: #6c757d;">Showing first 20 qubit pairs</p>';
    
    visualizationContent.innerHTML = html;
}

// Show loading spinner
function showLoading() {
    bellContent.innerHTML = '<div class="loading"><div class="spinner"></div><p>Generating entangled pairs...</p></div>';
    keyContent.innerHTML = '<div class="loading"><div class="spinner"></div><p>Processing measurements...</p></div>';
    securityContent.innerHTML = '<div class="loading"><div class="spinner"></div><p>Analyzing security...</p></div>';
}

// Show status message
function showStatus(message, type) {
    statusBox.textContent = message;
    statusBox.className = `status-box show ${type}`;
    
    setTimeout(() => {
        statusBox.classList.remove('show');
    }, 5000);
}

// Set buttons enabled/disabled
function setButtonsEnabled(enabled) {
    generateBtn.disabled = !enabled;
    eavesdropBtn.disabled = !enabled;
    generateBtn.style.opacity = enabled ? '1' : '0.6';
    eavesdropBtn.style.opacity = enabled ? '1' : '0.6';
}

// Clear results
function clearResults() {
    bellContent.innerHTML = '<p class="info-text">Click "Generate Key" to run the protocol</p>';
    keyContent.innerHTML = '<p class="info-text">Key will appear here after generation</p>';
    securityContent.innerHTML = '<p class="info-text">Security status will be displayed here</p>';
    visualizationContent.innerHTML = '<p class="info-text">Visualization will appear during key generation</p>';
    
    statusBox.classList.remove('show');
}

// Check if backend is running
window.addEventListener('load', async () => {
    try {
        const response = await fetch(`${API_BASE_URL}/health`);
        const data = await response.json();
        console.log('Backend connection successful:', data);
    } catch (error) {
        console.error('Cannot connect to backend. Make sure Flask server is running.');
        showStatus('⚠️ Cannot connect to backend server. Please start the Flask server first.', 'error');
    }
});


