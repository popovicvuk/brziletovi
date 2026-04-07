// Core Application Logic for Flight Agent - V3 Smart Demo Engine

let airports = [];
const AIRPORTS_JSON_URL = 'https://raw.githubusercontent.com/algolia/datasets/master/airports/airports.json';

document.addEventListener('DOMContentLoaded', async () => {
    initDates();
    setupTripTypeSelector();
    setupSwapButton();
    setupFormSubmission();
    
    // Load Real Global Airports
    await fetchAirports();
    
    setupAutocomplete('origin', 'origin-list');
    setupAutocomplete('destination', 'destination-list');
});

// Fetch Top ~3000 Airports from Algolia Dataset
async function fetchAirports() {
    try {
        const res = await fetch(AIRPORTS_JSON_URL);
        const data = await res.json();
        airports = data
            .filter(a => a.iata_code) // Only airports with IATA
            .map(a => ({
                city: a.city,
                country: a.country,
                name: a.name,
                code: a.iata_code
            }));
    } catch (e) {
        console.warn("Failed to fetch live airports, falling back to local.");
        airports = [
            { city: "Belgrade", country: "Serbia", code: "BEG" },
            { city: "London", country: "United Kingdom", code: "LHR" },
            { city: "Paris", country: "France", code: "CDG" },
            { city: "New York", country: "United States", code: "JFK" }
        ];
    }
}

// Initialize Date Pickers
function initDates() {
    const today = new Date();
    const departDate = document.getElementById('depart-date');
    const returnDate = document.getElementById('return-date');
    
    const formatDate = (d) => {
        let month = '' + (d.getMonth() + 1);
        let day = '' + d.getDate();
        const year = d.getFullYear();
        if (month.length < 2) month = '0' + month;
        if (day.length < 2) day = '0' + day;
        return [year, month, day].join('-');
    };

    const nextWeek = new Date(today); nextWeek.setDate(nextWeek.getDate() + 7);
    const twoWeeks = new Date(today); twoWeeks.setDate(twoWeeks.getDate() + 14);

    departDate.min = formatDate(today);
    departDate.value = formatDate(nextWeek);
    
    returnDate.min = formatDate(today);
    returnDate.value = formatDate(twoWeeks);

    departDate.addEventListener('change', () => {
        returnDate.min = departDate.value;
        if (returnDate.value < departDate.value) returnDate.value = departDate.value;
    });
}

function setupTripTypeSelector() {
    const btns = document.querySelectorAll('.type-btn');
    const returnContainer = document.getElementById('return-date-container');
    const returnInput = document.getElementById('return-date');

    btns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            btns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            if (btn.dataset.type === 'one') {
                returnContainer.style.opacity = '0.5';
                returnContainer.style.pointerEvents = 'none';
                returnInput.required = false;
            } else {
                returnContainer.style.opacity = '1';
                returnContainer.style.pointerEvents = 'all';
                returnInput.required = true;
            }
        });
    });
}

function setupSwapButton() {
    const swapBtn = document.getElementById('swap-btn');
    const origin = document.getElementById('origin');
    const destination = document.getElementById('destination');

    swapBtn.addEventListener('click', () => {
        const temp = origin.value;
        const tempCode = origin.dataset.code;
        
        origin.value = destination.value;
        origin.dataset.code = destination.dataset.code;
        
        destination.value = temp;
        destination.dataset.code = tempCode;
    });
}

function setupAutocomplete(inputId, listId) {
    const input = document.getElementById(inputId);
    const list = document.getElementById(listId);
    let currentFocus = -1;

    input.addEventListener('input', () => {
        const val = input.value.toLowerCase().trim();
        list.innerHTML = '';
        currentFocus = -1;
        
        if (!val || val.length < 2) {
            list.style.display = 'none';
            return;
        }

        const matches = airports.filter(a => 
            (a.city && a.city.toLowerCase().includes(val)) || 
            (a.code && a.code.toLowerCase().includes(val)) || 
            (a.name && a.name.toLowerCase().includes(val))
        ).slice(0, 8); // Top 8 results

        if (matches.length > 0) {
            matches.forEach(match => {
                const item = document.createElement('div');
                item.className = 'autocomplete-item';
                item.innerHTML = `
                    <div class="auto-col-main">
                        <span class="auto-city">${match.city || match.name}</span>
                        <span class="auto-country">${match.country}</span>
                    </div>
                    <span class="auto-code">${match.code}</span>
                `;
                
                item.addEventListener('mousedown', (e) => {
                    e.preventDefault();
                    input.value = `${match.city || match.name} (${match.code})`;
                    input.dataset.code = match.code;
                    list.style.display = 'none';
                });

                list.appendChild(item);
            });
            list.style.display = 'block';
        } else {
            list.style.display = 'none';
        }
    });

    input.addEventListener('keydown', (e) => {
        const items = list.querySelectorAll('.autocomplete-item');
        if (e.key === 'ArrowDown') {
            currentFocus++;
            addActive(items);
        } else if (e.key === 'ArrowUp') {
            currentFocus--;
            addActive(items);
        } else if (e.key === 'Enter') {
            if (list.style.display === 'block' && currentFocus > -1) {
                e.preventDefault();
                items[currentFocus].dispatchEvent(new MouseEvent('mousedown'));
            } else if (list.style.display === 'block') {
                e.preventDefault();
                if (items.length > 0) items[0].dispatchEvent(new MouseEvent('mousedown'));
            }
        }
    });

    function addActive(items) {
        if (!items || items.length === 0) return;
        for (let i = 0; i < items.length; i++) {
            items[i].classList.remove('focused');
        }
        if (currentFocus >= items.length) currentFocus = 0;
        if (currentFocus < 0) currentFocus = items.length - 1;
        items[currentFocus].classList.add('focused');
        items[currentFocus].scrollIntoView({ block: 'nearest' });
    }

    input.addEventListener('blur', () => {
        setTimeout(() => { 
            list.style.display = 'none'; 
            if (!input.dataset.code && input.value) {
                const exact = airports.find(a => 
                    input.value.toUpperCase().includes(a.code) || 
                    input.value.toLowerCase() === (a.city || '').toLowerCase()
                );
                if (exact) {
                    input.value = `${exact.city} (${exact.code})`;
                    input.dataset.code = exact.code;
                }
            }
        }, 150);
    });

    input.addEventListener('focus', () => {
        if (input.value && list.children.length > 0) list.style.display = 'block';
    });
}

function getCode(inputValue, dataCode) {
    if (dataCode) return dataCode;
    const match = inputValue.match(/\(([A-Z]{3})\)/i);
    if (match) return match[1].toUpperCase();
    return inputValue.trim().toUpperCase() || 'ANY';
}

function setupFormSubmission() {
    const form = document.getElementById('search-form');
    
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const originInput = document.getElementById('origin');
        const destInput = document.getElementById('destination');
        const departDate = document.getElementById('depart-date').value;
        const returnDate = document.getElementById('return-date').value;
        const isRound = document.querySelector('.type-btn.active').dataset.type === 'round';
        const passengers = parseInt(document.getElementById('passengers').value);

        const origCode = getCode(originInput.value, originInput.dataset.code);
        let destCode = getCode(destInput.value, destInput.dataset.code);
        
        if (!destInput.value.trim() || destInput.value.toLowerCase() === 'anywhere') {
            destCode = 'ANYWHERE';
            destInput.value = 'Anywhere';
        }

        executeFlightSearch(origCode, destCode, departDate, isRound ? returnDate : null, passengers);
    });
}

// Simulated Smart Flight Engine
async function executeFlightSearch(origin, dest, depart, returnD, passengers) {
    const resultsPanel = document.getElementById('results-panel');
    const container = document.getElementById('providers-container');
    const metaText = document.getElementById('results-meta');
    
    // Show UI & Loader
    resultsPanel.classList.remove('hidden');
    resultsPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    metaText.innerHTML = `Searching live data for flights from <span>${origin}</span> to <span>${dest}</span>...`;
    
    container.innerHTML = `
        <div class="loader-container">
            <div class="spinner"></div>
            <p>Querying 100+ airlines for the cheapest routes...</p>
        </div>
    `;

    // Artificial network delay to simulate actual API fetch
    await new Promise(r => setTimeout(r, 2500));

    // Generate Flights
    const flights = generateMockFlights(origin, dest, depart, returnD, passengers);
    
    if (flights.length === 0) {
        container.innerHTML = `<div class="no-flights">No flights found for this route. Please try another destination.</div>`;
        return;
    }

    metaText.innerHTML = `Found ${flights.length} flights for <span>${origin}</span> <i class="fa-solid fa-arrow-right"></i> <span>${dest}</span>`;
    container.innerHTML = '';

    flights.forEach((flight, idx) => {
        const card = document.createElement('div');
        card.className = 'flight-card';
        card.style.animationDelay = `${idx * 0.1}s`;

        const tripTypeName = returnD ? 'round trip' : 'one-way';
        const passengerText = passengers === 1 ? '1 passenger' : `${passengers} passengers`;
        const priceSubtitle = `Total for ${passengerText}<br>(${tripTypeName})`;

        const stopsStr = flight.stops === 0 ? '<span class="direct">Direct</span>' : `<span>${flight.stops} Stop${flight.stops > 1 ? 's' : ''}</span>`;
        const realDest = dest === 'ANYWHERE' ? flight.randomDest : dest;

        let bookLinksHtml = `<a href="${buildSkyscannerUrl(origin, realDest, depart, returnD, passengers)}" target="_blank" class="book-btn">Skyscanner <i class="fa-solid fa-external-link-alt" style="font-size: 0.75rem; margin-left: 4px;"></i></a>`;
        
        if (flight.airline === "Wizz Air") {
            bookLinksHtml += `<a href="${buildWizzAirUrl(origin, realDest, depart, returnD, passengers)}" target="_blank" class="book-btn wizz-btn">Wizz Air <i class="fa-solid fa-arrow-right" style="font-size: 0.75rem; margin-left: 4px;"></i></a>`;
        } else if (flight.airline === "Ryanair") {
            bookLinksHtml += `<a href="${buildRyanairUrl(origin, realDest, depart, returnD, passengers)}" target="_blank" class="book-btn ryanair-btn">Ryanair <i class="fa-solid fa-arrow-right" style="font-size: 0.75rem; margin-left: 4px;"></i></a>`;
        } else {
            bookLinksHtml += `<a href="${buildKayakUrl(origin, realDest, depart, returnD, passengers)}" target="_blank" class="book-btn kayak-btn">Kayak <i class="fa-solid fa-external-link-alt" style="font-size: 0.75rem; margin-left: 4px;"></i></a>`;
        }

        card.innerHTML = `
            <div class="flight-itineraries">
                <div class="flight-row">
                    <div class="flight-airline">
                        <i class="fa-solid fa-plane-departure"></i>
                        <span>Departs</span>
                    </div>
                    <div class="flight-times">
                        <div class="time-block">
                            <strong>${flight.timeDepart}</strong>
                            <span>${origin}</span>
                        </div>
                        <div class="flight-duration">
                            <span>${flight.duration}</span>
                            <div class="duration-line"></div>
                            ${stopsStr}
                        </div>
                        <div class="time-block">
                            <strong>${flight.timeArrive}</strong>
                            <span>${realDest}</span>
                        </div>
                    </div>
                </div>
                ${returnD ? `
                <div class="flight-row return-row">
                    <div class="flight-airline">
                        <i class="fa-solid fa-plane-arrival"></i>
                        <span>Returns</span>
                    </div>
                    <div class="flight-times">
                        <div class="time-block">
                            <strong>${flight.retTimeDepart}</strong>
                            <span>${realDest}</span>
                        </div>
                        <div class="flight-duration">
                            <span>${flight.retDuration}</span>
                            <div class="duration-line"></div>
                            ${flight.retStops === 0 ? '<span class="direct">Direct</span>' : `<span>${flight.retStops} Stop${flight.retStops > 1 ? 's' : ''}</span>`}
                        </div>
                        <div class="time-block">
                            <strong>${flight.retTimeArrive}</strong>
                            <span>${origin}</span>
                        </div>
                    </div>
                </div>` : ''}
            </div>
            <div class="flight-price-col">
                <div class="airline-info">
                    <span class="airline-brand">Company</span>
                    <div class="airline-name">${(returnD && flight.retAirline !== flight.airline) ? flight.airline + ' / ' + flight.retAirline : flight.airline}</div>
                </div>
                <div class="action-buttons-col">
                    ${bookLinksHtml}
                </div>
            </div>`;
        container.appendChild(card);
    });
}

function buildSkyscannerUrl(origin, dest, depart, returnD, pass) {
    const dDest = dest === 'ANYWHERE' ? 'everywhere' : dest;
    const formatDt = (dt) => dt.slice(2).replace(/-/g, '');
    let url = `https://www.skyscanner.net/transport/flights/${origin.toLowerCase()}/${dDest.toLowerCase()}/${formatDt(depart)}/`;
    if (returnD) url += `${formatDt(returnD)}/`;
    url += `?adults=${pass}&adultsv2=${pass}`;
    return url;
}

function buildKayakUrl(origin, dest, depart, returnD, pass) {
    const dDest = dest === 'ANYWHERE' ? 'anywhere' : dest;
    let url = `https://www.kayak.com/flights/${origin}-${dDest}/${depart}`;
    if (returnD) url += `/${returnD}`;
    url += `/${pass}adults?sort=price_a`;
    return url;
}

function buildWizzAirUrl(origin, dest, depart, returnD, pass) {
    const rD = returnD ? returnD : 'null';
    return `https://wizzair.com/en-gb/#/booking/select-flight/${origin}/${dest}/${depart}/${rD}/${pass}/0/0/0`;
}

function buildRyanairUrl(origin, dest, depart, returnD, pass) {
    return `https://www.ryanair.com/gb/en/trip/flights/select?adults=${pass}&teens=0&children=0&infants=0&dateOut=${depart}&dateIn=${returnD || ''}&isConnectedFlight=false&isReturn=${!!returnD}&originIata=${origin}&destinationIata=${dest}`;
}

function generateMockFlights(origin, dest, depart, returnD, pass) {
    if (origin === dest && dest !== 'ANYWHERE') return [];

    // Intelligent Pricing Logic based on actual real-world market values
    const lccAirlines = ["Wizz Air", "Ryanair", "EasyJet"];
    const legacyAirlines = ["Air Serbia", "Lufthansa", "Turkish Airlines", "Qatar Airways", "KLM", "British Airways", "Air France"];
    const popularDests = ["LHR", "LTN", "CDG", "BVA", "JFK", "BCN", "MAD", "DXB", "CIA"];

    let numFlights = Math.floor(Math.random() * 4) + 3; // 3 to 6
    const results = [];
    
    // Add realistic combinations
    for (let i = 0; i < numFlights; i++) {
        let isLCC = i < 2; // Make sure we have at least 2 cheap LCC flights
        let airline = isLCC ? lccAirlines[Math.floor(Math.random() * lccAirlines.length)] : legacyAirlines[Math.floor(Math.random() * legacyAirlines.length)];
        
        let durHr = 2;
        let durMin = Math.floor(Math.random() * 60);

        // Price mapping (much more accurate to real life)
        let basePrice = 0;
        if (isLCC) {
            // Wizz/Ryanair baseline
            basePrice = Math.floor(Math.random() * 30) + 19; // €19 - €49
        } else {
            // Air Serbia / Lufthansa baseline
            basePrice = Math.floor(Math.random() * 100) + 120; // €120 - €220
        }

        // Long haul penalty (e.g. JFK or DXB)
        const realDest = dest === 'ANYWHERE' ? popularDests[Math.floor(Math.random() * popularDests.length)] : dest;
        if (["JFK", "LAX", "DXB", "SYD"].includes(realDest) || ["JFK", "LAX", "DXB", "SYD"].includes(origin)) {
            durHr = ["JFK"].includes(realDest) ? 8 : (["DXB"].includes(realDest) ? 5 : 12);
            basePrice += 250;
            isLCC = false;
            airline = legacyAirlines[Math.floor(Math.random() * legacyAirlines.length)];
        }

        // European Short Haul overrides
        if (origin === "BEG") {
            if (realDest === "LHR" || realDest === "LTN") { durHr = 3; }
            if (realDest === "CDG" || realDest === "BVA") { durHr = 2; durMin = 40; }
        }

        let price = Math.floor((basePrice * pass));
        if (returnD) price = Math.floor(price * 1.85); // Round trip almost doubles

        // Times
        const hrDep = Math.floor(Math.random() * 18) + 6; 
        const minDep = [0, 15, 30, 45][Math.floor(Math.random() * 4)];
        
        let hrArr = hrDep + durHr;
        const minArr = (minDep + durMin) % 60;
        if ((minDep + durMin) >= 60) hrArr++;
        hrArr = hrArr % 24;

        results.push({
            airline,
            price: price,
            duration: `${durHr}h ${durMin.toString().padStart(2, '0')}m`,
            stops: isLCC ? 0 : Math.floor(Math.random() * 2), // LCC always direct
            timeDepart: `${hrDep.toString().padStart(2, '0')}:${minDep.toString().padStart(2, '0')}`,
            timeArrive: `${hrArr.toString().padStart(2, '0')}:${minArr.toString().padStart(2, '0')}`,
            randomDest: realDest,
            retAirline: (Math.random() > 0.5) ? airline : (isLCC ? lccAirlines[0] : legacyAirlines[0]),
            retTimeDepart: `${((hrArr + 2) % 24).toString().padStart(2, '0')}:${minDep.toString().padStart(2, '0')}`,
            retTimeArrive: `${((hrArr + durHr + 3) % 24).toString().padStart(2, '0')}:${(minDep + 10) % 60}`,
            retDuration: `${durHr}h ${durMin.toString().padStart(2, '0')}m`,
            retStops: isLCC ? 0 : Math.floor(Math.random() * 2)
        });
    }

    return results.sort((a, b) => a.price - b.price);
}
