// ==UserScript==
// @name         Webpage Observer
// @namespace    http://tampermonkey.net/
// @version      0.1
// @description  Observe webpage changes and highlight differences.
// @author       You
// @match        *://*/*
// @grant        GM_addStyle
// @grant        GM_notification
// @require      https://cdn.jsdelivr.net/npm/diff-match-patch@latest/index.js
// ==/UserScript==

(function() {
    'use strict';

    let isObserverEnabled = false;
    let cachedContent = '';
    let observerInterval = null;
    const CHECK_INTERVAL_MS = 5000; // Check every 5 seconds
    const dmp = new diff_match_patch();

    // Function to create and append the control button
    function createControlButton() {
        const button = document.createElement('button');
        button.id = 'webpage-observer-toggle-button';
        button.textContent = 'Webpage Observer: OFF';
        button.style.position = 'fixed';
        button.style.bottom = '20px';
        button.style.right = '20px';
        button.style.zIndex = '99999';
        button.style.padding = '10px';
        button.style.backgroundColor = '#f44336';
        button.style.color = 'white';
        button.style.border = 'none';
        button.style.borderRadius = '5px';
        button.style.cursor = 'pointer';

        button.addEventListener('click', () => {
            isObserverEnabled = !isObserverEnabled;
            if (isObserverEnabled) {
                button.textContent = 'Webpage Observer: ON';
                button.style.backgroundColor = '#4CAF50';
                startObserving();
            } else {
                button.textContent = 'Webpage Observer: OFF';
                button.style.backgroundColor = '#f44336';
                stopObserving();
            }
        });
        document.body.appendChild(button);
    }

    // Function to capture the current state of the webpage
    // This function now takes a selector to specify the area to observe
    function captureCurrentContent(selector = 'body') {
        const element = document.querySelector(selector);
        if (element) {
            // Temporarily remove highlight spans to get clean text for diffing
            const clonedElement = element.cloneNode(true);
            clonedElement.querySelectorAll('.webpage-observer-diff-added, .webpage-observer-diff-removed').forEach(el => {
                el.outerHTML = el.innerHTML;
            });
            return clonedElement.innerText;
        }
        return '';
    }

    // Function to apply diff highlighting to the DOM
    function applyDiffToDOM(targetElement, diffs) {
        // Clear previous highlights within the target element
        targetElement.querySelectorAll('.webpage-observer-diff-added, .webpage-observer-diff-removed').forEach(el => {
            el.outerHTML = el.innerHTML; // Remove the span, keep content
        });

        let newHtml = '';
        diffs.forEach(diff => {
            const type = diff[0]; // 0: common, 1: added, -1: removed
            const text = diff[1];
            // Escape HTML to prevent re-interpretation and script injection
            const escapedText = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');

            if (type === 1) {
                newHtml += `<span class="webpage-observer-diff-added">${escapedText}</span>`;
            } else if (type === -1) {
                newHtml += `<span class="webpage-observer-diff-removed">${escapedText}</span>`;
            } else {
                newHtml += escapedText;
            }
        });

        // To avoid infinite recursion, we need to ensure that modifying innerHTML
        // does not trigger the observer again. Since we are observing innerText,
        // changing innerHTML should be fine as long as the text content remains stable
        // after the diff application.
        targetElement.innerHTML = newHtml;
    }

    // Function to compare and highlight differences
    function compareAndHighlight() {
        if (!isObserverEnabled) return;

        // User can specify a selector for the observation area
        const observationSelector = localStorage.getItem('webpageObserverSelector') || 'body';
        const targetElement = document.querySelector(observationSelector);

        if (!targetElement) {
            console.warn(`Webpage Observer: Element with selector '${observationSelector}' not found.`);
            return;
        }

        const currentContent = captureCurrentContent(observationSelector);

        if (cachedContent === '') {
            cachedContent = currentContent;
            console.log('Webpage Observer: Initial content cached.');
            return;
        }

        if (currentContent !== cachedContent) {
            console.log('Webpage Observer: Changes detected!');
            GM_notification({
                title: 'Webpage Observer',
                text: 'Webpage content has changed!',
                timeout: 5000
            });

            // Perform diff using diff-match-patch
            const diffs = dmp.diff_main(cachedContent, currentContent);
            dmp.diff_cleanupSemantic(diffs);

            applyDiffToDOM(targetElement, diffs);

            cachedContent = currentContent; // Update cached content after highlighting
        }
    }

    // Function to start observing
    function startObserving() {
        cachedContent = ''; // Clear cached content to capture fresh state
        compareAndHighlight(); // Capture initial state
        observerInterval = setInterval(compareAndHighlight, CHECK_INTERVAL_MS);
        console.log('Webpage Observer: Started observing.');
    }

    // Function to stop observing
    function stopObserving() {
        if (observerInterval) {
            clearInterval(observerInterval);
            observerInterval = null;
        }
        console.log('Webpage Observer: Stopped observing.');
    }

    // Function to create and append the settings button and modal
    function createSettings() {
        const settingsButton = document.createElement('button');
        settingsButton.id = 'webpage-observer-settings-button';
        settingsButton.textContent = 'Settings';
        settingsButton.style.position = 'fixed';
        settingsButton.style.bottom = '60px';
        settingsButton.style.right = '20px';
        settingsButton.style.zIndex = '99999';
        settingsButton.style.padding = '10px';
        settingsButton.style.backgroundColor = '#007bff';
        settingsButton.style.color = 'white';
        settingsButton.style.border = 'none';
        settingsButton.style.borderRadius = '5px';
        settingsButton.style.cursor = 'pointer';
        document.body.appendChild(settingsButton);

        const modalHtml = `
            <div id="webpage-observer-modal" style="display:none; position:fixed; z-index:100000; left:0; top:0; width:100%; height:100%; overflow:auto; background-color: rgba(0,0,0,0.4);">
                <div style="background-color:#fefefe; margin:15% auto; padding:20px; border:1px solid #888; width:80%; max-width:500px; border-radius: 8px;">
                    <h2>Webpage Observer Settings</h2>
                    <label for="observation-area-selector">Observe Area (CSS Selector):</label>
                    <input type="text" id="observation-area-selector" style="width:100%; padding:8px; margin-top:5px; margin-bottom:15px; border:1px solid #ddd; border-radius:4px;" value="${localStorage.getItem('webpageObserverSelector') || 'body'}">
                    <button id="save-settings" style="background-color:#4CAF50; color:white; padding:10px 15px; border:none; border-radius:5px; cursor:pointer;">Save</button>
                    <button id="close-settings" style="background-color:#f44336; color:white; padding:10px 15px; border:none; border-radius:5px; cursor:pointer; margin-left:10px;">Close</button>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);

        const modal = document.getElementById('webpage-observer-modal');
        const selectorInput = document.getElementById('observation-area-selector');
        const saveButton = document.getElementById('save-settings');
        const closeButton = document.getElementById('close-settings');

        settingsButton.addEventListener('click', () => {
            selectorInput.value = localStorage.getItem('webpageObserverSelector') || 'body';
            modal.style.display = 'block';
        });

        saveButton.addEventListener('click', () => {
            localStorage.setItem('webpageObserverSelector', selectorInput.value);
            modal.style.display = 'none';
            alert('Settings saved! Changes will apply on next observation cycle or page reload.');
        });

        closeButton.addEventListener('click', () => {
            modal.style.display = 'none';
        });

        window.addEventListener('click', (event) => {
            if (event.target == modal) {
                modal.style.display = 'none';
            }
        });
    }

    // Initialize buttons and settings when the page loads
    window.addEventListener('load', () => {
        createControlButton();
        createSettings();
    });

    // Basic CSS for highlighting (more sophisticated diffing would require more styles)
    GM_addStyle(`
        .webpage-observer-diff-added {
            background-color: #d4edda; /* Light green for added text */
            color: #155724;
        }
        .webpage-observer-diff-removed {
            background-color: #f8d7da; /* Light red for removed text */
            color: #721c24;
            text-decoration: line-through;
        }
        /* This style is for general element changes, not text diffs */
        .webpage-observer-highlight-element {
            box-shadow: 0 0 10px 5px yellow; /* Yellow glow for element changes */
        }
    `);

})();