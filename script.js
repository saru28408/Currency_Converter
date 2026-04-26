


const form = document.querySelector("form");
const amountInput = document.querySelector("input[type='number']");
const sourceSelect = document.querySelectorAll("select")[0];
const destSelect = document.querySelectorAll("select")[1];
const outputBox = document.querySelector("output");

const flagRows = document.querySelectorAll(".flag-row");
const srcFlagRow = flagRows[0];
const dstFlagRow = flagRows[1];

let srcFlagImg = null;
let dstFlagImg = null;


let rates = null;        
let lastUpdatedUTC = ""; 


const POPULAR = [
  { code: "USD", name: "United States", iso2: "us" },
  { code: "EUR", name: "Eurozone",     iso2: "eu" }, 
  { code: "GBP", name: "United Kingdom", iso2: "gb" },
  { code: "INR", name: "India",        iso2: "in" },
  { code: "JPY", name: "Japan",        iso2: "jp" },
  { code: "AUD", name: "Australia",    iso2: "au" },
  { code: "CAD", name: "Canada",       iso2: "ca" },
  { code: "CHF", name: "Switzerland",  iso2: "ch" },
  { code: "CNY", name: "China",        iso2: "cn" },
  { code: "AED", name: "United Arab Emirates", iso2: "ae" }
];


const CODE_TO_ISO2 = POPULAR.reduce((acc, item) => {
  acc[item.code] = item.iso2;
  return acc;
}, {});


async function loadRates() {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD");
    const data = await res.json();
    rates = data.rates;
    lastUpdatedUTC = data.time_last_update_utc || "";

    setupFlagImages();

    
    populateSelects();
    updatePopularRates();

  } catch (err) {
    console.log("Failed to fetch rates:", err);
    outputBox.textContent = "Could not load rates.";
  }
}
loadRates();


function setupFlagImages() {
  
  if (srcFlagRow) srcFlagRow.innerHTML = "";
  if (dstFlagRow) dstFlagRow.innerHTML = "";

  
  srcFlagImg = document.createElement("img");
  srcFlagImg.id = "src-flag";
  srcFlagImg.alt = "Source country flag";
  srcFlagImg.style.height = "22px";
  srcFlagImg.style.borderRadius = "3px";
  srcFlagImg.style.boxShadow = "0 1px 2px rgba(0,0,0,0.1)";
  srcFlagRow && srcFlagRow.appendChild(srcFlagImg);

  
  dstFlagImg = document.createElement("img");
  dstFlagImg.id = "dst-flag";
  dstFlagImg.alt = "Destination country flag";
  dstFlagImg.style.height = "22px";
  dstFlagImg.style.borderRadius = "3px";
  dstFlagImg.style.boxShadow = "0 1px 2px rgba(0,0,0,0.1)";
  dstFlagRow && dstFlagRow.appendChild(dstFlagImg);

  
  const blank = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
  if (srcFlagImg) srcFlagImg.src = blank;
  if (dstFlagImg) dstFlagImg.src = blank;
}


function populateSelects() {
  if (!rates) return;

  
  function buildSelect(selectEl, excludeCode) {
    const current = selectEl.value;
    selectEl.innerHTML = "";

    
    const ph = document.createElement("option");
    ph.value = "";
    ph.textContent = "Select Currency";
    ph.disabled = true;
    ph.selected = true;
    selectEl.appendChild(ph);

    
    POPULAR.forEach(item => {
      if (item.code === excludeCode) return;
      if (rates[item.code] == null) return; 

      const opt = document.createElement("option");
      opt.value = item.code;                                   
      opt.textContent = `${item.name} — ${item.code}`;         
      selectEl.appendChild(opt);
    });

    
    if (current && current !== excludeCode) {
      selectEl.value = current;
      if (selectEl.value !== current) {
        selectEl.selectedIndex = 0;
      }
    }
  }

  
  buildSelect(sourceSelect, "");
  buildSelect(destSelect, "");
}

sourceSelect.addEventListener("change", () => {
  if (!rates) return;
  const src = sourceSelect.value || "";
  buildOther(destSelect, src);
  updateFlags();       
  maybeShowBaseRate();
});

destSelect.addEventListener("change", () => {
  if (!rates) return;
  const dst = destSelect.value || "";
  buildOther(sourceSelect, dst);
  updateFlags();       
  maybeShowBaseRate();
});


function buildOther(otherSelect, excludeCode) {
  const current = otherSelect.value;

  otherSelect.innerHTML = "";
  const ph = document.createElement("option");
  ph.value = "";
  ph.textContent = "Select Currency";
  ph.disabled = true;
  ph.selected = true;
  otherSelect.appendChild(ph);

  POPULAR.forEach(item => {
    if (item.code === excludeCode) return;
    if (rates[item.code] == null) return;

    const opt = document.createElement("option");
    opt.value = item.code;
    opt.textContent = `${item.name} — ${item.code}`;
    otherSelect.appendChild(opt);
  });

  if (current && current !== excludeCode) {
    otherSelect.value = current;
    if (otherSelect.value !== current) {
      otherSelect.selectedIndex = 0;
    }
  }
}

function updateFlags() {
  const src = sourceSelect.value;
  const dst = destSelect.value;

  
  function setFlag(imgEl, code) {
    if (!imgEl) return;
    if (!code) {
      
      imgEl.src = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
      imgEl.alt = "Flag";
      return;
    }
    const iso2 = CODE_TO_ISO2[code];
    if (!iso2) return;
    const url = `https://flagcdn.com/w40/${iso2}.png`;
    const url2x = `https://flagcdn.com/w80/${iso2}.png`; 
    imgEl.src = url;
    imgEl.srcset = `${url} 1x, ${url2x} 2x`;
    imgEl.alt = `${code} flag`;
  }

  setFlag(srcFlagImg, src);
  setFlag(dstFlagImg, dst);
}

function maybeShowBaseRate() {
  const src = sourceSelect.value;
  const dst = destSelect.value;
  if (!src || !dst || !rates) return;

  const baseRate = rates[dst] / rates[src]; 


  const amt = parseFloat(amountInput.value);
  if (!isNaN(amt) && amt > 0) {
    const usd = amt / rates[src];
    const finalVal = usd * rates[dst];
    outputBox.innerHTML = `
      ${finalVal.toFixed(2)}<br>
      <small style="font-size:0.9rem;color:#555;">(1 ${src} = ${baseRate.toFixed(4)} ${dst})</small>
    `;
  } else {
    
    outputBox.innerHTML = `
      <small style="font-size:0.95rem;color:#555;">1 ${src} = ${baseRate.toFixed(4)} ${dst}</small>
    `;
  }
}

amountInput.addEventListener("input", maybeShowBaseRate);

form.addEventListener("submit", function (e) {
  e.preventDefault();

  if (!rates) {
    outputBox.textContent = "Rates not loaded.";
    return;
  }

  const amount = parseFloat(amountInput.value);
  const src = sourceSelect.value;
  const dst = destSelect.value;

  if (!amount || !src || !dst) {
    outputBox.textContent = "Please enter amount and pick currencies.";
    return;
  }

  const usd = amount / rates[src];    
  const finalVal = usd * rates[dst];  
  const baseRate = rates[dst] / rates[src];

  outputBox.innerHTML = `
    ${finalVal.toFixed(2)}<br>
    <small style="font-size:0.9rem;color:#555;">(1 ${src} = ${baseRate.toFixed(4)} ${dst})</small>
  `;
});


form.addEventListener("reset", function () {
  outputBox.textContent = "---";
  if (rates) populateSelects();
  
  if (srcFlagImg) srcFlagImg.src = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
  if (dstFlagImg) dstFlagImg.src = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
});
``

function updatePopularRates() {
  if (!rates) return;

  
  const calc = (from, to) => {
    if (rates[from] == null || rates[to] == null) return "--";
    const value = rates[to] / rates[from]; 

    return value >= 1 ? value.toFixed(2) : value.toFixed(4);
  };

  
  const map = [
    { id: "rate-usd-inr", from: "USD", to: "INR" },
    { id: "rate-gbp-usd", from: "GBP", to: "USD" },
    { id: "rate-eur-usd", from: "EUR", to: "USD" },
    { id: "rate-usd-jpy", from: "USD", to: "JPY" },
    { id: "rate-aud-usd", from: "AUD", to: "USD" },
    { id: "rate-usd-cad", from: "USD", to: "CAD" }
  ];

  map.forEach(item => {
    const el = document.getElementById(item.id);
    if (el) el.textContent = calc(item.from, item.to);
  });


  const stamp = typeof lastUpdatedUTC === "string" && lastUpdatedUTC ? lastUpdatedUTC : "";
  const footer = document.getElementById("popular-updated");
  if (footer) {
    footer.textContent = stamp ? `* Live data as of ${stamp}` : `* Live data`;
  }
}


