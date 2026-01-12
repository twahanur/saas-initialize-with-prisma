#!/usr/bin/env node

/**
 * Helper script to generate customer ID arrays for Postman collection
 * Usage: node scripts/generate-customer-ids.js
 */

function generateCustomerIdArray(start, end) {
  const ids = [];
  for (let i = start; i <= end; i++) {
    ids.push(i);
  }
  return ids;
}

function formatAsJson(ids) {
  return JSON.stringify(ids);
}

console.log("=== Customer ID Array Generator ===\n");

// Generate various ranges for different scenarios
const scenarios = [
  { name: "First 50 customers", start: 1, end: 50 },
  { name: "Customers 51-100", start: 51, end: 100 },
  { name: "First 400 customers (Team Leader 1)", start: 1, end: 400 },
  { name: "Customers 401-800 (Team Leader 2)", start: 401, end: 800 },
  { name: "Customers 801-1200 (Team Leader 3)", start: 801, end: 1200 },
  { name: "Customers 1201-1600 (Team Leader 4)", start: 1201, end: 1600 },
  { name: "All 1600 customers", start: 1, end: 1600 },
];

scenarios.forEach(scenario => {
  const ids = generateCustomerIdArray(scenario.start, scenario.end);
  console.log(`\n${scenario.name}:`);
  console.log(`Count: ${ids.length}`);
  console.log(`JSON Array:\n${formatAsJson(ids)}\n`);
  console.log("-".repeat(80));
});

// Generate for agent distribution (80 customers per agent from Leader 1's batch)
console.log("\n=== Agent Distribution Examples (Team Leader 1: Customers 1-400) ===\n");

const agentDistributions = [
  { agent: 1, start: 1, end: 80 },
  { agent: 2, start: 81, end: 160 },
  { agent: 3, start: 161, end: 240 },
  { agent: 4, start: 241, end: 320 },
  { agent: 5, start: 321, end: 400 },
];

agentDistributions.forEach(dist => {
  const ids = generateCustomerIdArray(dist.start, dist.end);
  console.log(`Agent ${dist.agent} (Customers ${dist.start}-${dist.end}):`);
  console.log(formatAsJson(ids));
  console.log();
});

// Instructions
console.log("\n=== How to Use ===");
console.log("1. Copy the JSON array for your desired scenario");
console.log("2. Paste into Postman request body under 'customerIds' field");
console.log("3. Or set as collection variable 'allCustomerIds' for reuse");
console.log("\nFor Postman environment variable:");
console.log('  - Variable name: allCustomerIds');
console.log('  - Value: Copy one of the JSON arrays above');
console.log('  - Type: default');
