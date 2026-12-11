// ==UserScript==
// @name         Google Keep TRMNL Button
// @namespace    http://tampermonkey.net/
// @version      0.4
// @description  Adds a custom button to Google Keep edit modal
// @author       Your Name
// @match        https://keep.google.com/*
// @grant        GM_xmlhttpRequest
// @connect      usetrmnl.com
// @run-at       document-idle
// ==/UserScript==

(function () {
  "use strict";
  const WEBHOOK_URL =
    "https://usetrmnl.com/api/custom_plugins/5d3e5a26-a32b-40dc-9c58-9a95fef90df7";
  const MODAL_SELECTOR = ".VIpgJd-TUo6Hb";
  // The pin button in the modal header. The class names change over time, the
  // aria-label is the most stable hook.
  const PIN_SELECTOR =
    '.nQ1Faf, .IZ65Hb-nQ1Faf, div[role="button"][aria-label="Pin"], div[role="button"][aria-label="Unpin"], div[role="button"][aria-label="Pin note"], div[role="button"][aria-label="Unpin note"]';
  const BUTTON_CLASS = "custom-trmnl-button";

  // Function to highlight the selected modal window. Helpful during debugging.
  function highlightModal(modal) {
    const originalTransition = modal.style.transition;
    modal.style.transition = "box-shadow 0.3s ease";
    modal.style.boxShadow = "0 0 10px 4px rgba(255, 0, 0, 0.8)";

    setTimeout(() => {
      modal.style.boxShadow = "";
      modal.style.transition = originalTransition;
    }, 600);
  }

  // Function to get list items from the DOM
  function getListItems() {
    const modal = document.querySelector(MODAL_SELECTOR);
    if (!modal) {
      console.log("Modal window NOT found");
      return [];
    } else {
      highlightModal(modal);
      console.log("Modal window found");
    }

    // Find all list item text elements within the modal
    const items = Array.from(
      modal.querySelectorAll(".MPu53c .IZ65Hb-vIzZGf-L9AdLc-haAclf p, .MPu53c p"),
    )
      .map((item) => item.textContent.trim()) // Extract and trim text content
      .filter((itemText) => itemText); // Remove empty items

    // Log the extracted items to console
    console.log("Extracted todo items:", items);

    return items;
  }

  // Function to send data to webhook
  function sendToWebhook(items) {
    // console.log(items);

    // The list can have the value "List item" (usually at the start of the list, but also in the middle)
    // Remove all occurrences of "List item" from the array
    items = items.filter((item) => item !== "List item");
    // console.log(items);

    const firstFiveItems = items.slice(0, 5);
    const data = {
      merge_variables: {
        items: firstFiveItems,
      },
    };

    GM_xmlhttpRequest({
      method: "POST",
      url: WEBHOOK_URL,
      headers: {
        "Content-Type": "application/json",
      },
      data: JSON.stringify(data),
      onload: function (response) {
        console.log("Webhook response:", response);
        // Check if the response status is 429 (Too Many Requests)
        if (response.status === 429) {
          console.log("Received 429 response: Too Many Requests");
          alert("Error from TRML: Too Many Requests. Please try again later.");
        }
      },
      onerror: function (error) {
        console.error("Webhook error:", error);
      },
    });
  }

  // Add the stylesheet once. Keep's own icon-button classes are deliberately NOT
  // reused: they set `pointer-events: none` and `opacity: .71` on the element,
  // which makes an externally added button look greyed out and unclickable.
  function injectStyles() {
    if (document.getElementById("trmnl-button-styles")) return;
    const style = document.createElement("style");
    style.id = "trmnl-button-styles";
    style.textContent = `
      .${BUTTON_CLASS} {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 32px;
        height: 32px;
        min-width: 32px;
        min-height: 32px;
        flex: 0 0 auto;
        border-radius: 50%;
        cursor: pointer;
        pointer-events: auto;
        opacity: 1;
        user-select: none;
      }
      .${BUTTON_CLASS}:hover {
        background-color: rgba(60, 64, 67, 0.12);
      }
      .${BUTTON_CLASS}:focus-visible {
        outline: 2px solid #1a73e8;
        outline-offset: 1px;
      }
      .${BUTTON_CLASS} img {
        width: 20px;
        height: 20px;
        display: block;
        pointer-events: none;
      }
    `;
    document.head.appendChild(style);
  }

  // Function to create the custom button
  function createCustomButton() {
    const button = document.createElement("div");
    button.setAttribute("role", "button");
    button.className = BUTTON_CLASS;
    button.tabIndex = 0;
    button.setAttribute("aria-label", "Display on TRMNL");
    button.setAttribute("data-tooltip-text", "Display on TRMNL");
    button.title = "Display on TRMNL";

    // Add the icon
    const icon = document.createElement("img");
    icon.src = "https://usetrmnl.com/images/favicons/favicon-32x32.png";
    icon.alt = "TRMNL";
    icon.draggable = false;
    button.appendChild(icon);

    // Add click event listener
    button.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      const items = getListItems();
      sendToWebhook(items);
    });

    // Keyboard support, since the button is focusable
    button.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        button.click();
      }
    });

    return button;
  }

  // Keep renders the modal once and reuses it, so "hidden" means display:none.
  function getOpenModal() {
    const modal = document.querySelector(MODAL_SELECTOR);
    if (!modal || modal.style.display === "none") return null;
    const rect = modal.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 ? modal : null;
  }

  // Function to insert the button
  function insertButton() {
    const modal = getOpenModal();
    if (!modal || modal.querySelector("." + BUTTON_CLASS)) return;

    const pinButton = modal.querySelector(PIN_SELECTOR);
    if (!pinButton) return;

    // The pin button lives in the right-hand toolbar group of the header.
    // Inserting it there lets Keep's own flex layout place the button next to
    // the pin; an absolutely positioned overlay would not receive clicks.
    const buttonContainer = pinButton.parentElement;
    if (!buttonContainer) return;

    injectStyles();
    buttonContainer.insertBefore(createCustomButton(), pinButton);
  }

  // Insert button immediately if a modal is already open
  insertButton();

  // Create and insert the button when a note is opened
  const observer = new MutationObserver(() => {
    insertButton();
  });

  // Start observing the document body for changes
  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
})();
