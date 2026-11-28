
/* =========================================
   MODERN SMART CALCULATOR
   JavaScript Application Logic
   ========================================= */


/* 1. APPLICATION STATE */

let currentExpression = "";
let lastResult = null;
let justCalculated = false;
/* CALCULATION HISTORY STATE */
let calculationHistory = [];
/* THEME PREFERENCES */
const THEME_STORAGE_KEY = "smartCalculatorTheme";
let currentTheme = "dark";

const HISTORY_STORAGE_KEY = "smartCalculatorHistory";
const MAX_HISTORY_ITEMS = 20;


/* 2. GET HTML ELEMENTS */

const expressionDisplay = document.getElementById("expression");

const resultDisplay = document.getElementById("result");

const calculatorButtons = document.getElementById("calculatorButtons");
const historyList = document.getElementById("historyList");
const clearHistoryButton = document.getElementById("clearHistory");
const themeToggle = document.getElementById("themeToggle");


/* 3. DISPLAY MANAGEMENT */

function updateDisplay() {

    // Display the current expression
    expressionDisplay.textContent =
        currentExpression.replace(/\*/g, "×").replace(/\//g, "÷");

    // Display zero when the expression is empty
    if (currentExpression === "") {
        resultDisplay.textContent = "0";
        return;
    }

    // Show a live preview whenever the expression is valid
    try {
        const result = evaluateExpression(currentExpression);

        resultDisplay.textContent = formatResult(result);

    } catch (error) {

        // Keep the current display while the user
        // is entering an incomplete expression.

        if (justCalculated) {
            resultDisplay.textContent = "Error";
        }
    }
}


/* 4. FORMAT MATHEMATICAL RESULTS */

function formatResult(number) {

    if (!Number.isFinite(number)) {
        throw new Error("Invalid result");
    }

    // Remove floating-point precision noise
    const rounded = Number(number.toPrecision(12));

    // Avoid displaying negative zero
    return String(Object.is(rounded, -0) ? 0 : rounded);
}

/* CALCULATION HISTORY MANAGEMENT */

// 1. Load history from Local Storage
function loadHistory() {
    try {
        const savedHistory = localStorage.getItem(HISTORY_STORAGE_KEY);

        if (savedHistory) {
            const parsedHistory = JSON.parse(savedHistory);

            if (Array.isArray(parsedHistory)) {
                calculationHistory = parsedHistory
                    .filter(item =>
                        item &&
                        typeof item.expression === "string" &&
                        typeof item.result === "string"
                    )
                    .slice(0, MAX_HISTORY_ITEMS);
            }
        }
    } catch (error) {
        console.error("Unable to load history:", error);
        calculationHistory = [];
    }

    renderHistory();
}

/* THEME MANAGEMENT */

// 1. Apply the selected theme
function applyTheme(theme) {
    currentTheme = theme;

    document.body.setAttribute("data-theme", theme);
}


// 2. Save the selected theme
function saveTheme() {
    try {
        localStorage.setItem(
            THEME_STORAGE_KEY,
            currentTheme
        );
    } catch (error) {
        console.error("Unable to save theme:", error);
    }
}


// 3. Switch between dark and light themes
function toggleTheme() {
    const newTheme =
        currentTheme === "dark" ? "light" : "dark";

    applyTheme(newTheme);
    saveTheme();
}


// 4. Load the previously selected theme
function loadTheme() {
    try {
        const savedTheme =
            localStorage.getItem(THEME_STORAGE_KEY);

        if (savedTheme === "light" || savedTheme === "dark") {
            applyTheme(savedTheme);
        } else {
            applyTheme("dark");
        }
    } catch (error) {
        console.error("Unable to load theme:", error);
        applyTheme("dark");
    }
}


// 5. Connect the theme button
themeToggle.addEventListener("click", toggleTheme);



// 2. Save history to Local Storage
function saveHistory() {
    try {
        localStorage.setItem(
            HISTORY_STORAGE_KEY,
            JSON.stringify(calculationHistory)
        );
    } catch (error) {
        console.error("Unable to save history:", error);
    }
}


// 3. Add a calculation to history
function addHistoryEntry(expression, result) {
    const historyItem = {
        expression: expression,
        result: result,
        timestamp: Date.now()
    };

    calculationHistory.unshift(historyItem);

    // Retain only the latest 20 calculations
    calculationHistory = calculationHistory.slice(0, MAX_HISTORY_ITEMS);

    saveHistory();
    renderHistory();
}


// 4. Display calculation history
function renderHistory() {
    historyList.replaceChildren();

    if (calculationHistory.length === 0) {
        const emptyState = document.createElement("div");
        emptyState.className = "empty-history";

        const message = document.createElement("p");
        message.textContent = "No calculations yet.";

        const description = document.createElement("span");
        description.textContent =
            "Your calculation history will appear here.";

        emptyState.append(message, description);
        historyList.appendChild(emptyState);

        return;
    }

    calculationHistory.forEach(item => {
        const historyItem = document.createElement("div");
        historyItem.className = "history-item";

        const expression = document.createElement("div");
        expression.className = "history-expression";
        expression.textContent = item.expression
            .replace(/\*/g, "×")
            .replace(/\//g, "÷");

        const result = document.createElement("div");
        result.className = "history-result";
        result.textContent = "= " + item.result;

        historyItem.append(expression, result);
        historyList.appendChild(historyItem);
    });
}


// 5. Clear all calculation history
function clearCalculationHistory() {
    calculationHistory = [];

    saveHistory();
    renderHistory();
}


// 6. Connect the Clear button
clearHistoryButton.addEventListener(
    "click",
    clearCalculationHistory
);



/* 5. SAFE MATHEMATICAL EXPRESSION PARSER */

// This parser evaluates expressions without eval().
// Supported: +, -, *, /, %, decimals and parentheses.

function evaluateExpression(expression) {

    let position = 0;

    function skipSpaces() {
        while (
            expression[position] === " " ||
            expression[position] === "\t" ||
            expression[position] === "\n"
        ) {
            position++;
        }
    }


    // PRIMARY: Numbers and parentheses

    function parsePrimary() {

        skipSpaces();

        if (expression[position] === "(") {

            position++;

            const value = parseExpression();

            skipSpaces();

            if (expression[position] !== ")") {
                throw new Error("Missing closing parenthesis");
            }

            position++;

            return value;
        }

        // Read decimal or whole numbers
        const remaining = expression.slice(position);

        const match = remaining.match(/^(?:\d+\.?\d*|\.\d+)/);

        if (!match) {
            throw new Error("Invalid number");
        }

        position += match[0].length;

        const number = Number(match[0]);

        if (!Number.isFinite(number)) {
            throw new Error("Invalid number");
        }

        return number;
    }


    // FACTOR: Unary signs and percentage

    function parseFactor() {

        skipSpaces();

        let sign = 1;

        while (
            expression[position] === "+" ||
            expression[position] === "-"
        ) {

            if (expression[position] === "-") {
                sign *= -1;
            }

            position++;
            skipSpaces();
        }

        let value = parsePrimary();

        value *= sign;

        // Percentage: 50% becomes 0.5
        while (expression[position] === "%") {

            value /= 100;

            position++;
        }

        return value;
    }


    // TERM: Multiplication and division

    function parseTerm() {

        let value = parseFactor();

        while (true) {

            skipSpaces();

            const operator = expression[position];

            if (operator !== "*" && operator !== "/") {
                break;
            }

            position++;

            const nextValue = parseFactor();

            if (operator === "*") {
                value *= nextValue;
            } else {

                if (nextValue === 0) {
                    throw new Error("Division by zero");
                }

                value /= nextValue;
            }
        }

        return value;
    }


    // EXPRESSION: Addition and subtraction

    function parseExpression() {

        let value = parseTerm();

        while (true) {

            skipSpaces();

            const operator = expression[position];

            if (operator !== "+" && operator !== "-") {
                break;
            }

            position++;

            const nextValue = parseTerm();

            if (operator === "+") {
                value += nextValue;
            } else {
                value -= nextValue;
            }
        }

        return value;
    }


    // START EVALUATION

    const result = parseExpression();

    skipSpaces();

    // Reject any unprocessed characters
    if (position !== expression.length) {
        throw new Error("Invalid expression");
    }

    if (!Number.isFinite(result)) {
        throw new Error("Invalid calculation");
    }

    return result;
}


/* 6. HANDLE NUMBER AND OPERATOR INPUT */

function appendValue(value) {

    // Start a fresh calculation after pressing equals
    if (justCalculated) {

        if (
            /^[0-9.]$/.test(value) ||
            value === "%"
        ) {
            currentExpression = "";
        } else {
            currentExpression = String(lastResult);
        }

        justCalculated = false;
    }


    // Handle decimal point
    if (value === ".") {

        const lastNumber = currentExpression.match(/[\d.]+$/);

        if (lastNumber && lastNumber[0].includes(".")) {
            return;
        }

        if (
            currentExpression === "" ||
            /[+\-*/(]$/.test(currentExpression)
        ) {
            currentExpression += "0";
        }
    }


    // Handle percentage
    if (value === "%") {

        if (!/[\d)%]$/.test(currentExpression)) {
            return;
        }
    }


    // Handle arithmetic operators
    if (/^[+\-*/]$/.test(value)) {

        if (currentExpression === "") {

            if (value !== "-") {
                return;
            }

        } else if (/[+\-*/]$/.test(currentExpression)) {

            const lastOperator = currentExpression.slice(-1);

            // Permit unary negative numbers
            if (value === "-" && lastOperator !== "-") {
                currentExpression += value;
                updateDisplay();
                return;
            }

            // Replace the previous operator
            currentExpression =
                currentExpression.slice(0, -1);
        }
    }


    currentExpression += value;

    updateDisplay();
}


/* 7. CLEAR ALL */

function clearAll() {

    currentExpression = "";

    lastResult = null;

    justCalculated = false;

    updateDisplay();
}


/* 8. CLEAR ENTRY */

function clearEntry() {

    if (justCalculated) {
        clearAll();
        return;
    }

    // Remove the most recently entered number
    const numberPattern = /(\d+\.?\d*|\.\d+)%?$/;

    if (numberPattern.test(currentExpression)) {

        currentExpression =
            currentExpression.replace(numberPattern, "");

    } else if (/[+\-*/]$/.test(currentExpression)) {

        currentExpression =
            currentExpression.slice(0, -1);
    }

    updateDisplay();
}


/* 9. POSITIVE / NEGATIVE TOGGLE */

function toggleSign() {

    if (justCalculated) {
        currentExpression = String(lastResult);
        justCalculated = false;
    }

    const match = currentExpression.match(
        /(\d+\.?\d*|\.\d+)%?$/
    );

    if (!match) {
        return;
    }

    const token = match[0];

    const start = currentExpression.length - token.length;

    const beforeNumber = currentExpression.slice(0, start);

    // Check whether this number already has a unary minus
    if (
        beforeNumber.endsWith("-") &&
        (
            beforeNumber.length === 1 ||
            /[+\-*/(]$/.test(beforeNumber.slice(0, -1))
        )
    ) {

        currentExpression =
            beforeNumber.slice(0, -1) + token;

    } else {

        currentExpression =
            beforeNumber + "-" + token;
    }

    updateDisplay();
}



/* 10. CALCULATE */
function calculate() {
    if (currentExpression === "") return;

    try {
        // Store the expression before calculating
        const originalExpression = currentExpression;

        // Evaluate the expression
        const result = evaluateExpression(originalExpression);

        // Update calculator state
        lastResult = result;
        justCalculated = true;

        // Save successful calculation to history
        addHistoryEntry(
            originalExpression,
            formatResult(result)
        );

        // Display final expression and result
        expressionDisplay.textContent =
            originalExpression
                .replace(/\*/g, "×")
                .replace(/\//g, "÷") + " =";

        resultDisplay.textContent = formatResult(result);

    } catch (error) {
        resultDisplay.textContent = "Error";

        console.error(
            "Calculation error:",
            error.message
        );

        justCalculated = false;
    }
}

/* 11. BUTTON CLICK HANDLING */

calculatorButtons.addEventListener("click", function(event) {

    const button = event.target.closest("button");

    if (!button) {
        return;
    }

    const value = button.dataset.value;

    const action = button.dataset.action;


    // Number and operator buttons
    if (value !== undefined) {

        appendValue(value);

        return;
    }


    // Utility buttons
    switch (action) {

        case "clear":
            clearAll();
            break;

        case "clear-entry":
            clearEntry();
            break;

        case "toggle-sign":
            toggleSign();
            break;

        case "calculate":
            calculate();
            break;
    }

});


/* INITIALIZE APPLICATION */
loadTheme();
loadHistory();
updateDisplay();

/* =========================================
   13. FULL KEYBOARD SUPPORT
   ========================================= */

document.addEventListener("keydown", function(event) {

    // Do not intercept keyboard input inside form fields
    if (
        event.target.matches("input, textarea, select") ||
        event.target.isContentEditable
    ) {
        return;
    }

    const key = event.key;


    // NUMBER KEYS
    if (/^[0-9]$/.test(key)) {

        appendValue(key);

        event.preventDefault();

        return;
    }


    // ARITHMETIC OPERATORS
    if (["+", "-", "*", "/", "%"].includes(key)) {

        appendValue(key);

        event.preventDefault();

        return;
    }


    // MULTIPLICATION SHORTCUT
    if (key.toLowerCase() === "x") {

        appendValue("*");

        event.preventDefault();

        return;
    }


    // DECIMAL POINT
    if (key === ".") {

        appendValue(".");

        event.preventDefault();

        return;
    }


    // PARENTHESES
    if (key === "(" || key === ")") {

        if (justCalculated) {
            currentExpression = "";
            justCalculated = false;
        }

        currentExpression += key;

        loadHistory();
updateDisplay();
       
/* =========================================
   13. FULL KEYBOARD SUPPORT
   ========================================= */

document.addEventListener("keydown", function(event) {

    // Do not intercept keyboard input inside form fields
    if (
        event.target.matches("input, textarea, select") ||
        event.target.isContentEditable
    ) {
        return;
    }

    const key = event.key;


    // NUMBER KEYS
    if (/^[0-9]$/.test(key)) {

        appendValue(key);

        event.preventDefault();

        return;
    }


    // ARITHMETIC OPERATORS
    if (["+", "-", "*", "/", "%"].includes(key)) {

        appendValue(key);

        event.preventDefault();

        return;
    }


    // MULTIPLICATION SHORTCUT
    if (key.toLowerCase() === "x") {

        appendValue("*");

        event.preventDefault();

        return;
    }


    // DECIMAL POINT
    if (key === ".") {

        appendValue(".");

        event.preventDefault();

        return;
    }


    // PARENTHESES
    if (key === "(" || key === ")") {

        if (justCalculated) {
            currentExpression = "";
            justCalculated = false;
        }

        currentExpression += key;

        updateDisplay();

        event.preventDefault();

        return;
    }


    // CALCULATE USING ENTER OR =
    if (key === "Enter" || key === "=") {

        calculate();

        event.preventDefault();

        return;
    }


    // DELETE LAST ENTRY
    if (key === "Backspace") {

        clearEntry();

        event.preventDefault();

        return;
    }


    // CLEAR EVERYTHING
    if (key === "Escape") {

        clearAll();

        event.preventDefault();

        return;
    }

});


        event.preventDefault();

        return;
    }


    // CALCULATE USING ENTER OR =
    if (key === "Enter" || key === "=") {

        calculate();

        event.preventDefault();

        return;
    }


    // DELETE LAST ENTRY
    if (key === "Backspace") {

        clearEntry();

        event.preventDefault();

        return;
    }


    // CLEAR EVERYTHING
    if (key === "Escape") {

        clearAll();

        event.preventDefault();

        return;
    }

});

