// The 7 real results for "manthan logistics private limited", in the order the search returns them.
const N = 'Manthan Logistics Private Limited'
const R = [
  ['U10578RJ2006PTC147813', N, 'Rajasthan', 'Active', '2006-11-19', 14600000, ''],
  ['U98736TG2000PTC157129', N, 'Telangana', 'Active', '2000-12-05', 32800000, 'Harbourly Trading Pvt Ltd'],
  ['U16488TG1997PTC100685', N, 'Telangana', 'Active', '1997-10-23', 42900000, 'Harbourly Electricals Private Limited'],
  ['U41667KA1994PTC104110', N, 'Karnataka', 'Active', '1994-04-25', 600000, ''],
  ['U36240MH2012PTC125756', N, 'Maharashtra', 'Amalgamated', '2012-01-07', 12900000, ''],
  ['U10105KL2018PLC137675', 'Manthan Logistics Limited', 'Kerala', 'Amalgamated', '2018-02-17', 30300000, ''],
  ['U42931RJ2008PTC175761', 'Manthan Logistics India Private Limited', 'Rajasthan', 'Amalgamated', '2008-06-11', 11800000, ''],
].map(([number, name, state, status, date, capital, old]) => ({ number, name, state, status, date, capital, old, year: date.slice(0, 4) }))
const day = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
const rupees = (n) => `₹${n.toLocaleString('en-IN')}`
document.querySelector('#top').innerHTML = `
  <h1>Find a company</h1>
  <form class="search" onsubmit="return false"><input aria-label="Company name, old name or number" value="manthan logistics private limited"><button class="main">Search</button></form>
  <div class="filters"><select aria-label="State"><option>All states</option></select><button class="more">All 4 statuses</button>
  <div class="statuses">${['Active', 'Amalgamated', 'Strike Off', 'Under Liquidation'].map((s) => `<label><input type="checkbox" checked>${s}</label>`).join('')}</div></div>
  <p class="total"><strong>7 companies</strong>, showing 1 to 7</p>`
