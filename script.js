/* =========================================
   RYOEHXCHANGE
   Currency Converter v1.2
   API: Frankfurter V2
   ========================================= */


// ---------- DOM ELEMENTS ----------

const amountInput = document.getElementById("amount");

const fromCurrency = document.getElementById("from-currency");
const toCurrency = document.getElementById("to-currency");

const resultOutput = document.getElementById("result");
const exchangeRate = document.getElementById("exchange-rate");
const lastUpdated = document.getElementById("last-updated");

const rateStatus = document.getElementById("rate-status");
const swapButton = document.getElementById("swap-button");

const form = document.getElementById("converter-form");
const convertButton = document.getElementById("convert-button");
const buttonText = document.getElementById("button-text");

const errorMessage = document.getElementById("error-message");

const themeToggle = document.getElementById("theme-toggle");
const themeIcon = document.getElementById("theme-icon");


// ---------- CONFIGURATION ----------

const API_BASE = "https://api.frankfurter.dev/v2";

const REQUEST_TIMEOUT = 12000;
const CACHE_DURATION = 5 * 60 * 1000;

const FALLBACK_CURRENCIES = [
    { code: "EUR", name: "Euro" },
    { code: "USD", name: "United States Dollar" },
    { code: "GBP", name: "British Pound" },
    { code: "JPY", name: "Japanese Yen" },
    { code: "CHF", name: "Swiss Franc" },
    { code: "CAD", name: "Canadian Dollar" },
    { code: "AUD", name: "Australian Dollar" },
    { code: "CNY", name: "Chinese Yuan" },
    { code: "INR", name: "Indian Rupee" },
    { code: "BRL", name: "Brazilian Real" },
    { code: "SEK", name: "Swedish Krona" },
    { code: "NOK", name: "Norwegian Krone" }
];


// ---------- CURRENCY FLAGS ----------

const CURRENCY_FLAGS = {
    EUR: "🇪🇺",
    USD: "🇺🇸",
    GBP: "🇬🇧",
    JPY: "🇯🇵",
    CHF: "🇨🇭",
    CAD: "🇨🇦",
    AUD: "🇦🇺",
    NZD: "🇳🇿",
    CNY: "🇨🇳",
    INR: "🇮🇳",
    BRL: "🇧🇷",
    RUB: "🇷🇺",
    KRW: "🇰🇷",
    SEK: "🇸🇪",
    NOK: "🇳🇴",
    DKK: "🇩🇰",
    PLN: "🇵🇱",
    CZK: "🇨🇿",
    HUF: "🇭🇺",
    TRY: "🇹🇷",
    MXN: "🇲🇽",
    SGD: "🇸🇬",
    HKD: "🇭🇰",
    ZAR: "🇿🇦",
    THB: "🇹🇭",
    IDR: "🇮🇩",
    PHP: "🇵🇭",
    MYR: "🇲🇾",
    ILS: "🇮🇱",
    ISK: "🇮🇸",
    UAH: "🇺🇦",
    AED: "🇦🇪",
    SAR: "🇸🇦",
    PLN: "🇵🇱",
    RON: "🇷🇴",
    BGN: "🇧🇬",
    HRK: "🇭🇷",
    TWD: "🇹🇼",
    VND: "🇻🇳",
    PKR: "🇵🇰",
    EGP: "🇪🇬",
    MAD: "🇲🇦",
    KES: "🇰🇪",
    NGN: "🇳🇬",
    CLP: "🇨🇱",
    COP: "🇨🇴",
    PEN: "🇵🇪",
    ARS: "🇦🇷",
    UYU: "🇺🇾",
    GEL: "🇬🇪",
    THB: "🇹🇭"
};

function getCurrencyFlag(code) {
    return CURRENCY_FLAGS[code] || "🌐";
}


// ---------- APPLICATION STATE ----------

let currencies = [];

const rateCache = new Map();

let requestId = 0;
let debounceTimer = null;
let currentController = null;


// ---------- FETCH WITH TIMEOUT ----------

async function fetchWithTimeout(url, options = {}) {
    const controller = new AbortController();

    const parentSignal = options.signal;

    const timeoutId = setTimeout(() => {
        controller.abort();
    }, REQUEST_TIMEOUT);

    const abortParent = () => controller.abort();

    if (parentSignal) {
        if (parentSignal.aborted) {
            controller.abort();
        } else {
            parentSignal.addEventListener(
                "abort",
                abortParent,
                { once: true }
            );
        }
    }

    try {
        return await fetch(url, {
            ...options,
            signal: controller.signal
        });
    } finally {
        clearTimeout(timeoutId);

        if (parentSignal) {
            parentSignal.removeEventListener(
                "abort",
                abortParent
            );
        }
    }
}


// ---------- THEME MANAGEMENT ----------

function getSavedTheme() {
    try {
        return localStorage.getItem("ryoehxchange-theme");
    } catch {
        return null;
    }
}


function saveTheme(theme) {
    try {
        localStorage.setItem("ryoehxchange-theme", theme);
    } catch {
        // Theme still works without local storage.
    }
}


function updateThemeIcon(theme) {
    if (theme === "light") {
        themeIcon.innerHTML = `
            <circle cx="12" cy="12" r="4"/>
            <path d="
                M12 2v2
                M12 20v2
                M4.93 4.93l1.42 1.42
                M17.65 17.65l1.42 1.42
                M2 12h2
                M20 12h2
                M4.93 19.07l1.42-1.42
                M17.65 6.35l1.42-1.42
            "/>
        `;
    } else {
        themeIcon.innerHTML = `
            <path d="
                M20.9 13.1
                A9 9 0 0 1 10.9 3.1
                A9 9 0 1 0 20.9 13.1Z
            "/>
        `;
    }
}


function setTheme(theme) {
    document.documentElement.dataset.theme = theme;

    updateThemeIcon(theme);

    themeToggle.setAttribute(
        "aria-label",
        theme === "dark"
            ? "Switch to light theme"
            : "Switch to dark theme"
    );

    const themeColor = theme === "dark"
        ? "#0b0b0b"
        : "#f7f7f7";

    const themeMeta = document.querySelector(
        'meta[name="theme-color"]'
    );

    if (themeMeta) {
        themeMeta.setAttribute("content", themeColor);
    }

    saveTheme(theme);
}


function initializeTheme() {
    const savedTheme = getSavedTheme();

    const preferredTheme =
        window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: light)").matches
            ? "light"
            : "dark";

    const initialTheme =
        savedTheme === "light" || savedTheme === "dark"
            ? savedTheme
            : preferredTheme;

    setTheme(initialTheme);
}


themeToggle.addEventListener("click", () => {
    const currentTheme =
        document.documentElement.dataset.theme;

    setTheme(
        currentTheme === "dark" ? "light" : "dark"
    );
});


// ---------- UI HELPERS ----------

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.hidden = false;
}


function clearError() {
    errorMessage.textContent = "";
    errorMessage.hidden = true;
}


function setStatus(message, state = "") {
    rateStatus.className = "rate-status";

    if (state) {
        rateStatus.classList.add(state);
    }

    const indicator = document.createElement("span");
    indicator.className = "status-indicator";

    rateStatus.replaceChildren(
        indicator,
        document.createTextNode(message)
    );
}


function setLoading(loading) {
    convertButton.disabled = loading;

    buttonText.textContent = loading
        ? "Updating exchange rate..."
        : "Convert";

    if (loading) {
        setStatus("Updating", "loading");
    }
}


function resetConversion() {
    resultOutput.textContent = "—";
    exchangeRate.textContent = "—";
    lastUpdated.textContent = "Last updated: —";
}


// ---------- CUSTOM CURRENCY MENUS ----------

function renderCurrencyMenu(type, search = "") {
    const dropdown = document.getElementById(
        `${type}-dropdown`
    );

    const optionsContainer = dropdown.querySelector(
        ".currency-options"
    );

    const selectedCode = type === "from"
        ? fromCurrency.value
        : toCurrency.value;

    const query = search.trim().toLowerCase();

    const filteredCurrencies = currencies.filter(currency => {
        return (
            currency.code.toLowerCase().includes(query) ||
            currency.name.toLowerCase().includes(query)
        );
    });

    optionsContainer.replaceChildren();

    if (filteredCurrencies.length === 0) {
        const empty = document.createElement("p");

        empty.className = "currency-empty";
        empty.textContent = "No currencies found";

        optionsContainer.appendChild(empty);

        return;
    }

    filteredCurrencies.forEach(currency => {
        const option = document.createElement("button");

        option.type = "button";
        option.className = "currency-option";

        if (currency.code === selectedCode) {
            option.classList.add("selected");
        }

        // Flag
        const flag = document.createElement("span");

        flag.className = "option-flag";
        flag.textContent = getCurrencyFlag(currency.code);

        // Currency details
        const details = document.createElement("span");

        details.className = "option-details";

        const code = document.createElement("span");

        code.className = "option-code";
        code.textContent = currency.code;

        const name = document.createElement("span");

        name.className = "option-name";
        name.textContent = currency.name;

        details.append(code, name);

        // Selected indicator
        const check = document.createElement("span");

        check.className = "option-check";
        check.textContent =
            currency.code === selectedCode ? "✓" : "";

        option.append(flag, details, check);

        // Selection
        option.addEventListener("click", () => {
            const select = type === "from"
                ? fromCurrency
                : toCurrency;

            select.value = currency.code;

            select.dispatchEvent(
                new Event("change", { bubbles: true })
            );

            updateCurrencyTriggers();
            closeCurrencyMenus();
        });

        optionsContainer.appendChild(option);
    });
}


function updateCurrencyTriggers() {
    const selectors = [
        {
            type: "from",
            select: fromCurrency
        },
        {
            type: "to",
            select: toCurrency
        }
    ];

    selectors.forEach(({ type, select }) => {
        const trigger = document.getElementById(
            `${type}-trigger`
        );

        const currency = currencies.find(
            item => item.code === select.value
        );

        if (!currency) return;

        trigger.querySelector(
            ".currency-flag"
        ).textContent = getCurrencyFlag(currency.code);

        trigger.querySelector(
            ".currency-code"
        ).textContent = currency.code;

        trigger.setAttribute(
            "aria-label",
            `Choose ${type === "from" ? "source" : "target"} currency. Currently ${currency.code}`
        );
    });
}


function closeCurrencyMenus() {
    document.querySelectorAll(".currency-dropdown").forEach(menu => {
        menu.hidden = true;
    });

    document.querySelectorAll(".currency-trigger").forEach(trigger => {
        trigger.setAttribute("aria-expanded", "false");
    });
}


function initializeCurrencyMenus() {
    ["from", "to"].forEach(type => {
        const trigger = document.getElementById(
            `${type}-trigger`
        );

        const dropdown = document.getElementById(
            `${type}-dropdown`
        );

        const search = dropdown.querySelector(
            ".currency-search"
        );

        // Open and close dropdown
        trigger.addEventListener("click", () => {
            const isOpen = !dropdown.hidden;

            closeCurrencyMenus();

            if (!isOpen) {
                dropdown.hidden = false;

                trigger.setAttribute(
                    "aria-expanded",
                    "true"
                );

                search.value = "";

                renderCurrencyMenu(type);

                search.focus();
            }
        });

        // Search currencies
        search.addEventListener("input", () => {
            renderCurrencyMenu(type, search.value);
        });
    });

    // Close when clicking outside
    document.addEventListener("click", event => {
        if (!event.target.closest(".custom-select")) {
            closeCurrencyMenus();
        }
    });

    // Close with Escape
    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeCurrencyMenus();
        }
    });
}


// ---------- CURRENCY MANAGEMENT ----------

async function fetchCurrencies() {
    try {
        const response = await fetchWithTimeout(
            `${API_BASE}/currencies`
        );

        if (!response.ok) {
            throw new Error(
                `Currency API returned HTTP ${response.status}`
            );
        }

        const data = await response.json();

        if (!Array.isArray(data) || data.length === 0) {
            throw new Error("Invalid currency list.");
        }

        currencies = data
            .map(item => ({
                code: item.iso_code || item.code || item.currency,
                name: item.name
            }))
            .filter(item => item.code && item.name)
            .sort((a, b) =>
                a.code.localeCompare(b.code)
            );

        if (currencies.length === 0) {
            throw new Error(
                "No valid currencies found in API response."
            );
        }

        setStatus(
            `${currencies.length} currencies available`,
            "success"
        );

    } catch (error) {
        console.error("Currency loading failed:", error);

        currencies = FALLBACK_CURRENCIES;

        setStatus("Using offline currency list", "error");
    }

    populateCurrencySelects();
}


function populateCurrencySelects() {
    const createOptions = selectedCode => {
        const fragment = document.createDocumentFragment();

        currencies.forEach(currency => {
            const option = document.createElement("option");

            option.value = currency.code;
            option.textContent = currency.code;
            option.title = currency.name;

            if (currency.code === selectedCode) {
                option.selected = true;
            }

            fragment.appendChild(option);
        });

        return fragment;
    };

    fromCurrency.replaceChildren(
        createOptions("EUR")
    );

    toCurrency.replaceChildren(
        createOptions("USD")
    );

    fromCurrency.disabled = false;
    toCurrency.disabled = false;

    swapButton.disabled = false;

    convertButton.disabled = false;
    buttonText.textContent = "Convert";

    // Enable custom dropdowns
    document.getElementById("from-trigger").disabled = false;
    document.getElementById("to-trigger").disabled = false;

    initializeCurrencyMenus();
    updateCurrencyTriggers();
}


// ---------- NUMBER FORMATTING ----------

function formatAmount(value, currency) {
    return new Intl.NumberFormat(
        navigator.language || "en-US",
        {
            style: "decimal",
            minimumFractionDigits: 2,
            maximumFractionDigits: 6
        }
    ).format(value);
}


function formatRate(value) {
    return new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 6
    }).format(value);
}


// ---------- EXCHANGE RATE API ----------

async function fetchExchangeRate(base, quote) {
    const cacheKey = `${base}-${quote}`;

    const cachedRate = rateCache.get(cacheKey);

    if (
        cachedRate &&
        Date.now() - cachedRate.timestamp < CACHE_DURATION
    ) {
        return cachedRate.data;
    }

    const response = await fetchWithTimeout(
        `${API_BASE}/rate/${base}/${quote}`,
        {
            signal: currentController.signal
        }
    );

    if (!response.ok) {
        throw new Error(
            `Exchange rate unavailable (HTTP ${response.status}).`
        );
    }

    const data = await response.json();

    if (
        !data ||
        !Number.isFinite(Number(data.rate)) ||
        Number(data.rate) <= 0
    ) {
        throw new Error("Invalid exchange rate received.");
    }

    data.rate = Number(data.rate);

    rateCache.set(cacheKey, {
        data,
        timestamp: Date.now()
    });

    return data;
}


// ---------- CONVERSION ----------

async function convertCurrency() {
    const currentRequest = ++requestId;

    if (currentController) {
        currentController.abort();
    }

    currentController = new AbortController();

    clearError();

    const amountText = amountInput.value.trim();
    const amount = Number(amountText);

    const base = fromCurrency.value;
    const quote = toCurrency.value;

    // Validate amount
    if (
        amountText === "" ||
        !Number.isFinite(amount) ||
        amount < 0
    ) {
        resetConversion();

        setStatus("Invalid amount", "error");

        showError(
            "Please enter a valid non-negative amount."
        );

        setLoading(false);

        return;
    }

    // Validate currencies
    if (!base || !quote) {
        resetConversion();

        setStatus("Select currencies", "error");

        showError("Please select both currencies.");

        setLoading(false);

        return;
    }

    setLoading(true);

    try {
        let rate;
        let rateDate = null;

        if (base === quote) {
            rate = 1;
        } else {
            const data = await fetchExchangeRate(base, quote);

            rate = data.rate;
            rateDate = data.date;
        }

        // Ignore outdated requests
        if (currentRequest !== requestId) {
            return;
        }

        const convertedAmount = amount * rate;

        if (!Number.isFinite(convertedAmount)) {
            throw new Error("Conversion result is too large.");
        }

        resultOutput.textContent = formatAmount(
            convertedAmount,
            quote
        );

        exchangeRate.textContent =
            `1 ${base} = ${formatRate(rate)} ${quote}`;

        lastUpdated.textContent = rateDate
            ? `Rate date: ${rateDate}`
            : "Same currency";

        setStatus("Rate available", "success");

    } catch (error) {
        if (error.name === "AbortError") {
            if (currentRequest === requestId) {
                resetConversion();

                setStatus("Request timed out", "error");

                showError(
                    "The request timed out. Check your connection and try again."
                );
            }

            return;
        }

        if (currentRequest !== requestId) {
            return;
        }

        console.error("Conversion error:", error);

        resetConversion();

        setStatus("Unavailable", "error");

        showError(
            error.message || "Unable to convert currencies."
        );

    } finally {
        if (currentRequest === requestId) {
            setLoading(false);
        }
    }
}


// ---------- SWAP CURRENCIES ----------

swapButton.addEventListener("click", () => {
    const previousBase = fromCurrency.value;

    fromCurrency.value = toCurrency.value;
    toCurrency.value = previousBase;

    updateCurrencyTriggers();

    closeCurrencyMenus();

    convertCurrency();
});


// ---------- EVENT LISTENERS ----------

// Manual conversion
form.addEventListener("submit", event => {
    event.preventDefault();

    clearTimeout(debounceTimer);

    convertCurrency();
});


// Automatic conversion when amount changes
amountInput.addEventListener("input", () => {
    clearTimeout(debounceTimer);

    debounceTimer = setTimeout(() => {
        convertCurrency();
    }, 450);
});


// Automatic conversion when currencies change
fromCurrency.addEventListener(
    "change",
    convertCurrency
);

toCurrency.addEventListener(
    "change",
    convertCurrency
);


// ---------- INITIALIZATION ----------

async function initializeApp() {
    initializeTheme();

    setStatus("Loading currencies", "loading");

    await fetchCurrencies();

    await convertCurrency();
}


// Start application
initializeApp();