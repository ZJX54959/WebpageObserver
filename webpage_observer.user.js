// ==UserScript==
// @name         Webpage Observer
// @namespace    http://tampermonkey.net/
// @version      0.1
// @description  Observe webpage changes and highlight differences.
// @author       You
// @match        *://*/*
// @grant        GM_addStyle
// @grant        GM_notification

// ==/UserScript==

(function() {
    'use strict';

    let isObserverEnabled = localStorage.getItem('webpageObserverEnabled') === 'true';
    let cachedContent = '';
    let observerInterval = null;
    const CHECK_INTERVAL_MS = 5000; // Check every 5 seconds


    // Function to create and append the control button
    function createControlButton() {
        const button = document.createElement('button');
        button.id = 'webpage-observer-toggle-button';

        if (isObserverEnabled) {
            button.textContent = 'Webpage Observer: ON';
            button.style.backgroundColor = '#4CAF50';
        } else {
            button.textContent = 'Webpage Observer: OFF';
            button.style.backgroundColor = '#f44336';
        }

        button.style.position = 'fixed';
        button.style.bottom = '20px';
        button.style.right = '20px';
        button.style.zIndex = '99999';
        button.style.padding = '10px';
        button.style.color = 'white';
        button.style.border = 'none';
        button.style.borderRadius = '5px';
        button.style.cursor = 'pointer';

        button.addEventListener('click', () => {
            isObserverEnabled = !isObserverEnabled;
            localStorage.setItem('webpageObserverEnabled', isObserverEnabled);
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

            return clonedElement.innerText;
        }
        return '';
    }


    // Function to apply diff highlighting to the DOM
    function applyHighlightToDOM(targetElement) {
        // Clear previous highlights
        targetElement.classList.remove('webpage-observer-highlight-element');
        // Add highlight
        targetElement.classList.add('webpage-observer-highlight-element');
        // Remove highlight after a short delay
        setTimeout(() => {
            targetElement.classList.remove('webpage-observer-highlight-element');
        }, 2000); // Highlight for 2 seconds
    }

    function showInPageNotification(message) {
        const notification = document.createElement('div');
        notification.style.position = 'fixed';
        notification.style.top = '20px';
        notification.style.left = '50%';
        notification.style.transform = 'translateX(-50%)';
        notification.style.padding = '10px 20px';
        notification.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
        notification.style.color = 'white';
        notification.style.borderRadius = '5px';
        notification.style.zIndex = '100000';
        notification.textContent = message;
        document.body.appendChild(notification);

        setTimeout(() => {
            document.body.removeChild(notification);
        }, 3000);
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
            const notificationMessage = 'Webpage content has changed!';
            GM_notification({
                text: notificationMessage,
                title: 'Webpage Observer',
                highlight: true,
                timeout: 5000
            });
            showInPageNotification(notificationMessage);
            applyHighlightToDOM(targetElement);
            cachedContent = currentContent; // Update cached content after highlighting
        }
    }

    // Function to start observing
    function startObserving() {
        cachedContent = ''; // Clear cached content to capture fresh state
        compareAndHighlight(); // Capture initial state
        const interval = parseInt(localStorage.getItem('webpageObserverInterval') || CHECK_INTERVAL_MS, 10);
        observerInterval = setInterval(compareAndHighlight, interval);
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

    function restartObserving() {
        if (isObserverEnabled) {
            stopObserving();
            startObserving();
        }
    }





    // Function to create and append the settings button and modal
    function createSettings() {
        // Create settings button
        const settingsButton = document.createElement('button');
        settingsButton.id = 'webpage-observer-settings';
        settingsButton.innerHTML = '⚙️';
        settingsButton.style.position = 'fixed';
        settingsButton.style.bottom = '60px'; // Adjusted position to avoid overlap
        settingsButton.style.right = '20px';
        settingsButton.style.zIndex = '99999';
        settingsButton.style.width = '40px';
        settingsButton.style.height = '40px';
        settingsButton.style.borderRadius = '50%';
        settingsButton.style.backgroundColor = '#4CAF50';
        settingsButton.style.color = 'white';
        settingsButton.style.border = 'none';
        settingsButton.style.cursor = 'pointer';
        settingsButton.style.fontSize = '20px';
        settingsButton.style.display = 'flex';
        settingsButton.style.justifyContent = 'center';
        settingsButton.style.alignItems = 'center';
        settingsButton.title = 'Webpage Observer Settings';
        document.body.appendChild(settingsButton);

        const modalHtml = `
            <div id="webpage-observer-modal" style="display:none; position:fixed; z-index:100000; left:0; top:0; width:100%; height:100%; overflow:auto; background-color: rgba(0,0,0,0.4);">
                <div style="background-color:#fefefe; margin:15% auto; padding:20px; border:1px solid #888; width:80%; max-width:500px; border-radius: 8px;">
                    <h2>Webpage Observer Settings</h2>
                    <label for="observation-area-selector">Observe Area (CSS Selector):</label>
                    <input type="text" id="observation-area-selector" style="width:100%; padding:8px; margin-top:5px; margin-bottom:5px; border:1px solid #ddd; border-radius:4px;" value="${localStorage.getItem('webpageObserverSelector') || 'body'}">
                    <div style="font-size:12px; color:#666; margin-bottom:15px;">
                        Examples: 
                        <span style="cursor:pointer;" onclick="document.getElementById('observation-area-selector').value='body'">body</span>, 
                        <span style="cursor:pointer;" onclick="document.getElementById('observation-area-selector').value='#main-content'">#main-content</span>, 
                        <span style="cursor:pointer;" onclick="document.getElementById('observation-area-selector').value='.article'">.article</span>
                    </div>
                    <label for="check-interval">Check Interval (milliseconds):</label>
                    <input type="number" id="check-interval" style="width:100%; padding:8px; margin-top:5px; margin-bottom:15px; border:1px solid #ddd; border-radius:4px;" value="${localStorage.getItem('webpageObserverInterval') || CHECK_INTERVAL_MS}">
                    <button id="save-settings" style="background-color:#4CAF50; color:white; padding:10px 15px; border:none; border-radius:5px; cursor:pointer;">Save</button>
                    <button id="close-settings" style="background-color:#f44336; color:white; padding:10px 15px; border:none; border-radius:5px; cursor:pointer; margin-left:10px;">Close</button>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);

        const modal = document.getElementById('webpage-observer-modal');
        const selectorInput = document.getElementById('observation-area-selector');
        const intervalInput = document.getElementById('check-interval');
        const saveButton = document.getElementById('save-settings');
        const closeButton = document.getElementById('close-settings');

        settingsButton.addEventListener('click', () => {
            selectorInput.value = localStorage.getItem('webpageObserverSelector') || 'body';
            intervalInput.value = localStorage.getItem('webpageObserverInterval') || CHECK_INTERVAL_MS;
            modal.style.display = 'block';
        });

        saveButton.addEventListener('click', () => {
            localStorage.setItem('webpageObserverSelector', selectorInput.value);
            localStorage.setItem('webpageObserverInterval', intervalInput.value);
            modal.style.display = 'none';
            alert('Settings saved! The page will now reload to apply changes.');
            location.reload();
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
        if (isObserverEnabled) {
            startObserving();
        }
    });

    // Basic CSS for highlighting (more sophisticated diffing would require more styles)
    GM_addStyle(`
        .webpage-observer-highlight-element {
            background-color: yellow !important; /* Yellow background for element changes */
            transition: background-color 1s ease-in-out;
        }
    `);

})();