const sanitizeInput = (value) => {
    return typeof value === "string" ? value.trim().toLowerCase() : "";
};

const isValidEmail = (email) => {
    if (typeof email !== "string") return false;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

const isStrongPassword = (password) => {
    if (typeof password !== "string") return false;
    return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/.test(password);
};

const validateRequired = (fields, requiredKeys) => {
    for (const key of requiredKeys) {
        if (typeof fields[key] !== "string" || fields[key].trim() === "") {
            return key + " is required";
        }
    }
    return null;
};

const validateEmail = (email) => {
    if (typeof email !== "string" || email.trim() === "") return "Email is required";
    if (!isValidEmail(email)) return "Invalid email format";
    return null;
};

const validatePassword = (password) => {
    if (typeof password !== "string" || password === "") return "Password is required";
    if (!isStrongPassword(password)) {
        return "Password must have 8+ chars, upper, lower, number, and special char";
    }
    return null;
};

module.exports = {
    sanitizeInput,
    isValidEmail,
    isStrongPassword,
    validateRequired,
    validateEmail,
    validatePassword
};
