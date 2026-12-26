
/* =================================
   IP SUBNET CALCULATOR
   Calculation + Theme + Examples
================================= */

const form = document.getElementById("calculatorForm");
const ipInput = document.getElementById("ipAddress");
const cidrInput = document.getElementById("cidrPrefix");
const errorMessage = document.getElementById("errorMessage");
const copyButton = document.getElementById("copyButton");

const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const themeText = document.getElementById("themeText");

let lastResults = null;

// =================================
// IPv4 validation
// =================================

function isValidIPv4(ip) {
    const parts = ip.split(".");

    if (parts.length !== 4) {
        return false;
    }

    return parts.every(part => {
        if (!/^\d{1,3}$/.test(part)) {
            return false;
        }

        const number = Number(part);

        return number >= 0 && number <= 255;
    });
}

// =================================
// IP conversion
// =================================

function ipToNumber(ip) {
    return ip.split(".").reduce((result, part) => {
        return result * 256 + Number(part);
    }, 0);
}

function numberToIP(number) {
    return [
        Math.floor(number / 16777216) % 256,
        Math.floor(number / 65536) % 256,
        Math.floor(number / 256) % 256,
        number % 256
    ].join(".");
}

// Convert an IP address to binary
function ipToBinary(ip) {
    return ip.split(".")
        .map(part => Number(part).toString(2).padStart(8, "0"))
        .join(".");
}

// =================================
// Subnet calculation
// =================================

function calculateSubnet(ip, prefix) {

    const ipNumber = ipToNumber(ip);

    const totalIPs = Math.pow(2, 32 - prefix);

    const subnetMask = prefix === 0
        ? 0
        : 4294967296 - totalIPs;

    const wildcardMask = 4294967295 - subnetMask;

    const networkAddress =
        Math.floor(ipNumber / totalIPs) * totalIPs;

    const broadcastAddress =
        networkAddress + totalIPs - 1;

    let firstUsable;
    let lastUsable;
    let usableHosts;

    if (prefix === 32) {
        firstUsable = networkAddress;
        lastUsable = networkAddress;
        usableHosts = 1;
    } else if (prefix === 31) {
        // Both addresses are usable in an IPv4 /31 point-to-point subnet.
        firstUsable = networkAddress;
        lastUsable = broadcastAddress;
        usableHosts = 2;
    } else {
        firstUsable = networkAddress + 1;
        lastUsable = broadcastAddress - 1;
        usableHosts = totalIPs - 2;
    }

    return {
        inputIP: ip,
        network: numberToIP(networkAddress),
        broadcast: numberToIP(broadcastAddress),
        mask: numberToIP(subnetMask),
        wildcard: numberToIP(wildcardMask),
        firstUsable: numberToIP(firstUsable),
        lastUsable: numberToIP(lastUsable),
        totalIPs: totalIPs.toLocaleString("en-US"),
        usableHosts: usableHosts.toLocaleString("en-US"),
        cidr: "/" + prefix,
        prefix: prefix,
        hostBits: 32 - prefix,
        networkBits: prefix,
        binaryIP: ipToBinary(ip),
        binaryMask: ipToBinary(numberToIP(subnetMask)),
        binaryNetwork: ipToBinary(numberToIP(networkAddress)),
        binaryBroadcast: ipToBinary(numberToIP(broadcastAddress)),
        networkClass: getNetworkClass(ip),
        addressType: getAddressType(ip)
    };
}

// =================================
// Network class
// =================================

function getNetworkClass(ip) {
    const firstOctet = Number(ip.split(".")[0]);

    if (firstOctet >= 1 && firstOctet <= 126) {
        return "Class A";
    }

    if (firstOctet >= 128 && firstOctet <= 191) {
        return "Class B";
    }

    if (firstOctet >= 192 && firstOctet <= 223) {
        return "Class C";
    }

    if (firstOctet >= 224 && firstOctet <= 239) {
        return "Class D";
    }

    return "Class E";
}

// =================================
// Address type
// =================================

function getAddressType(ip) {
    const octets = ip.split(".").map(Number);

    const a = octets[0];
    const b = octets[1];

    if (a === 127) {
        return "Loopback";
    }

    if (a === 169 && b === 254) {
        return "Link-local";
    }

    if (
        a === 10 ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168)
    ) {
        return "Private";
    }

    if (a >= 224 && a <= 239) {
        return "Multicast";
    }

    if (a === 0 || a >= 240) {
        return "Reserved";
    }

    return "Public";
}

// =================================
// Display results
// =================================

function displayResults(results) {

    const output = {
        resultNetwork: results.network,
        resultBroadcast: results.broadcast,
        resultMask: results.mask,
        resultWildcard: results.wildcard,
        resultFirstUsable: results.firstUsable,
        resultLastUsable: results.lastUsable,
        resultTotalIPs: results.totalIPs,
        resultUsableHosts: results.usableHosts,
        resultCidr: results.cidr,
        binaryIP: results.binaryIP,
        binaryMask: results.binaryMask,
        binaryNetwork: results.binaryNetwork,
        binaryBroadcast: results.binaryBroadcast,
        networkClass: results.networkClass,
        addressType: results.addressType,
        hostBits: results.hostBits,
        networkBits: results.networkBits
    };

    Object.entries(output).forEach(([id, value]) => {
        document.getElementById(id).textContent = value;
    });
}

// =================================
// Form submission
// =================================

form.addEventListener("submit", function(event) {

    event.preventDefault();

    errorMessage.textContent = "";
    lastResults = null;
    copyButton.disabled = true;

    const ip = ipInput.value.trim();
    const prefixText = cidrInput.value.trim();
    const prefix = Number(prefixText);

    if (!isValidIPv4(ip)) {
        errorMessage.textContent =
            "Please enter a valid IPv4 address.";
        return;
    }

    if (
        prefixText === "" ||
        !Number.isInteger(prefix) ||
        prefix < 0 ||
        prefix > 32
    ) {
        errorMessage.textContent =
            "CIDR prefix must be a number between 0 and 32.";
        return;
    }

    const results = calculateSubnet(ip, prefix);

    lastResults = results;

    displayResults(results);

    copyButton.disabled = false;

    document.getElementById("resultsSection").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});

// =================================
// Quick examples
// =================================

document.querySelectorAll(".example-btn").forEach(button => {

    button.addEventListener("click", function() {

        ipInput.value = this.dataset.ip;
        cidrInput.value = this.dataset.cidr;

        form.requestSubmit();
    });
});

// =================================
// Copy all results
// =================================

copyButton.addEventListener("click", async function() {

    if (!lastResults) {
        return;
    }

    const text = [
        "IP SUBNET CALCULATOR",
        "====================",
        `IP Address: ${lastResults.inputIP}`,
        `CIDR Prefix: ${lastResults.cidr}`,
        `Network Address: ${lastResults.network}`,
        `Broadcast Address: ${lastResults.broadcast}`,
        `Subnet Mask: ${lastResults.mask}`,
        `Wildcard Mask: ${lastResults.wildcard}`,
        `First Usable IP: ${lastResults.firstUsable}`,
        `Last Usable IP: ${lastResults.lastUsable}`,
        `Total IP Addresses: ${lastResults.totalIPs}`,
        `Usable Hosts: ${lastResults.usableHosts}`,
        `IP Binary: ${lastResults.binaryIP}`,
        `Subnet Mask Binary: ${lastResults.binaryMask}`,
        `Network Class: ${lastResults.networkClass}`,
        `Address Type: ${lastResults.addressType}`,
        `Network Bits: ${lastResults.networkBits}`,
        `Host Bits: ${lastResults.hostBits}`
    ].join("\n");

    const originalText = copyButton.innerHTML;

    try {

        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
        } else {

            const temporary = document.createElement("textarea");

            temporary.value = text;
            temporary.style.position = "fixed";
            temporary.style.opacity = "0";

            document.body.appendChild(temporary);
            temporary.select();

            const copied = document.execCommand("copy");

            temporary.remove();

            if (!copied) {
                throw new Error("Copy failed");
            }
        }

        copyButton.textContent = "Copied! ✓";

    } catch (error) {

        copyButton.textContent = "Copy Failed";
    }

    setTimeout(() => {
        copyButton.innerHTML = originalText;
    }, 2000);
});

// =================================
// Dark / Light mode
// =================================

function applyTheme(theme) {

    const isDark = theme === "dark";

    document.body.classList.toggle("dark-mode", isDark);

    themeIcon.textContent = isDark ? "☀️" : "🌙";
    themeText.textContent = isDark ? "Light Mode" : "Dark Mode";

    themeToggle.setAttribute(
        "aria-label",
        isDark ? "Switch to light mode" : "Switch to dark mode"
    );
}

function saveTheme(theme) {
    try {
        localStorage.setItem("ip-calculator-theme", theme);
    } catch (error) {
        // The calculator still works if browser storage is unavailable.
    }
}

function loadTheme() {
    try {
        return localStorage.getItem("ip-calculator-theme") || "light";
    } catch (error) {
        return "light";
    }
}

applyTheme(loadTheme());

themeToggle.addEventListener("click", function() {

    const newTheme = document.body.classList.contains("dark-mode")
        ? "light"
        : "dark";

    applyTheme(newTheme);
    saveTheme(newTheme);
});

// =================================
// Default calculation
// =================================

form.requestSubmit();
