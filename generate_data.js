const fs = require('fs');
const path = require('path');

// Years: 2021-2033
const years = [2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];

// Geographies with their region grouping
const regions = {
  "North America": ["U.S.", "Canada"],
  "Europe": ["U.K.", "Germany", "Italy", "France", "Spain", "Russia", "Rest of Europe"],
  "Asia Pacific": ["China", "India", "Japan", "South Korea", "ASEAN", "Australia", "Rest of Asia Pacific"],
  "Latin America": ["Brazil", "Argentina", "Mexico", "Rest of Latin America"],
  "Middle East & Africa": ["GCC", "South Africa", "Rest of Middle East & Africa"]
};

// Used lubricating oil / waste oil collection & recovery market segments
const segmentTypes = {
  "By Source Oil Type": {
    "Used Engine Oil": 0.30,
    "Used Industrial Lubricating Oil": 0.18,
    "Used Hydraulic Oil": 0.15,
    "Used Gear / Transmission Oil": 0.12,
    "Used Turbine / Compressor Oil": 0.10,
    "Used Marine Lubricants": 0.08,
    "Used Metalworking / Process-Related Lubricants": 0.07
  },
  "By Waste Generator / Source Sector": {
    "Passenger Vehicle Workshops": 0.22,
    "Commercial Vehicle / Fleet Operators": 0.18,
    "Mining & Construction Equipment Operators": 0.14,
    "Industrial Manufacturing Plants": 0.16,
    "Power Generation Facilities": 0.08,
    "Marine / Shipping Operators": 0.07,
    "Rail / Heavy Mobility Operators": 0.07,
    "Agriculture Equipment Operators": 0.08
  },
  "By Collection Channel": {
    "OEM / Lubricant Brand Collection Programs": 0.15,
    "Authorized Collection Agents": 0.25,
    "Independent Aggregators": 0.30,
    "Industrial Direct Contracts": 0.20,
    "Retail Workshop / Garage Collection": 0.10
  },
  "By Recovery / Treatment Route": {
    "Re-Refining into Base Oil": 0.35,
    "Reprocessing / Industrial Fuel Recovery": 0.30,
    "Co-Processing / Energy Recovery": 0.20,
    "Disposal / Low-Value Treatment": 0.15
  },
  "By End-Use of Recovered Output": {
    "Automotive Lubricants": 0.25,
    "Industrial Lubricants": 0.22,
    "Process Oils / Specialty Oils": 0.15,
    "Marine Lubricants": 0.10,
    "Fuel Applications": 0.18,
    "Other Industrial Reuse": 0.10
  }
};

// Regional base values (USD Million) for 2021 - total market per region
const regionBaseValues = {
  "North America": 150,
  "Europe": 115,
  "Asia Pacific": 70,
  "Latin America": 28,
  "Middle East & Africa": 22
};

// Country share within region (must sum to ~1.0)
const countryShares = {
  "North America": { "U.S.": 0.82, "Canada": 0.18 },
  "Europe": { "U.K.": 0.18, "Germany": 0.22, "Italy": 0.12, "France": 0.16, "Spain": 0.10, "Russia": 0.08, "Rest of Europe": 0.14 },
  "Asia Pacific": { "China": 0.28, "India": 0.12, "Japan": 0.25, "South Korea": 0.12, "ASEAN": 0.10, "Australia": 0.07, "Rest of Asia Pacific": 0.06 },
  "Latin America": { "Brazil": 0.45, "Argentina": 0.15, "Mexico": 0.25, "Rest of Latin America": 0.15 },
  "Middle East & Africa": { "GCC": 0.45, "South Africa": 0.25, "Rest of Middle East & Africa": 0.30 }
};

// Growth rates (CAGR) per region
const regionGrowthRates = {
  "North America": 0.085,
  "Europe": 0.078,
  "Asia Pacific": 0.105,
  "Latin America": 0.092,
  "Middle East & Africa": 0.088
};

// Segment-specific growth multipliers (relative to regional base CAGR)
const segmentGrowthMultipliers = {
  "By Source Oil Type": {
    "Used Engine Oil": 0.95,
    "Used Industrial Lubricating Oil": 1.02,
    "Used Hydraulic Oil": 1.05,
    "Used Gear / Transmission Oil": 1.08,
    "Used Turbine / Compressor Oil": 1.10,
    "Used Marine Lubricants": 1.06,
    "Used Metalworking / Process-Related Lubricants": 1.12
  },
  "By Waste Generator / Source Sector": {
    "Passenger Vehicle Workshops": 0.98,
    "Commercial Vehicle / Fleet Operators": 1.05,
    "Mining & Construction Equipment Operators": 1.08,
    "Industrial Manufacturing Plants": 1.02,
    "Power Generation Facilities": 1.10,
    "Marine / Shipping Operators": 1.06,
    "Rail / Heavy Mobility Operators": 1.04,
    "Agriculture Equipment Operators": 1.07
  },
  "By Collection Channel": {
    "OEM / Lubricant Brand Collection Programs": 1.12,
    "Authorized Collection Agents": 1.05,
    "Independent Aggregators": 0.95,
    "Industrial Direct Contracts": 1.08,
    "Retail Workshop / Garage Collection": 0.92
  },
  "By Recovery / Treatment Route": {
    "Re-Refining into Base Oil": 1.10,
    "Reprocessing / Industrial Fuel Recovery": 1.05,
    "Co-Processing / Energy Recovery": 1.08,
    "Disposal / Low-Value Treatment": 0.88
  },
  "By End-Use of Recovered Output": {
    "Automotive Lubricants": 1.02,
    "Industrial Lubricants": 1.06,
    "Process Oils / Specialty Oils": 1.08,
    "Marine Lubricants": 1.05,
    "Fuel Applications": 1.10,
    "Other Industrial Reuse": 1.12
  }
};

// Volume multiplier: thousand tonnes per USD Million
const volumePerMillionUSD = 850;

// Seeded pseudo-random for reproducibility
let seed = 42;
function seededRandom() {
  seed = (seed * 16807 + 0) % 2147483647;
  return (seed - 1) / 2147483646;
}

function addNoise(value, noiseLevel = 0.03) {
  return value * (1 + (seededRandom() - 0.5) * 2 * noiseLevel);
}

function roundTo1(val) {
  return Math.round(val * 10) / 10;
}

function roundToInt(val) {
  return Math.round(val);
}

function generateTimeSeries(baseValue, growthRate, roundFn) {
  const series = {};
  for (let i = 0; i < years.length; i++) {
    const year = years[i];
    const rawValue = baseValue * Math.pow(1 + growthRate, i);
    series[year] = roundFn(addNoise(rawValue));
  }
  return series;
}

function generateData(isVolume) {
  const data = {};
  const roundFn = isVolume ? roundToInt : roundTo1;
  const multiplier = isVolume ? volumePerMillionUSD : 1;

  // Generate data for each region and country
  for (const [regionName, countries] of Object.entries(regions)) {
    const regionBase = regionBaseValues[regionName] * multiplier;
    const regionGrowth = regionGrowthRates[regionName];

    // Region-level data
    data[regionName] = {};
    for (const [segType, segments] of Object.entries(segmentTypes)) {
      data[regionName][segType] = {};
      for (const [segName, share] of Object.entries(segments)) {
        const segGrowth = regionGrowth * segmentGrowthMultipliers[segType][segName];
        const segBase = regionBase * share;
        data[regionName][segType][segName] = generateTimeSeries(segBase, segGrowth, roundFn);
      }
    }

    // Add "By Country" for each region
    data[regionName]["By Country"] = {};
    for (const country of countries) {
      const cShare = countryShares[regionName][country];
      const countryGrowthVariation = 1 + (seededRandom() - 0.5) * 0.06;
      const countryBase = regionBase * cShare;
      const countryGrowth = regionGrowth * countryGrowthVariation;
      data[regionName]["By Country"][country] = generateTimeSeries(countryBase, countryGrowth, roundFn);
    }

    // Country-level data
    for (const country of countries) {
      const cShare = countryShares[regionName][country];
      const countryBase = regionBase * cShare;
      const countryGrowthVariation = 1 + (seededRandom() - 0.5) * 0.04;
      const countryGrowth = regionGrowth * countryGrowthVariation;

      data[country] = {};
      for (const [segType, segments] of Object.entries(segmentTypes)) {
        data[country][segType] = {};
        for (const [segName, share] of Object.entries(segments)) {
          const segGrowth = countryGrowth * segmentGrowthMultipliers[segType][segName];
          const segBase = countryBase * share;
          const shareVariation = 1 + (seededRandom() - 0.5) * 0.1;
          data[country][segType][segName] = generateTimeSeries(segBase * shareVariation, segGrowth, roundFn);
        }
      }
    }
  }

  return data;
}

function buildSegmentationAnalysis() {
  const analysis = { Global: {} };

  for (const [segType, segments] of Object.entries(segmentTypes)) {
    analysis.Global[segType] = {};
    for (const segName of Object.keys(segments)) {
      analysis.Global[segType][segName] = {};
    }
  }

  analysis.Global["By Region"] = {};
  for (const [regionName, countries] of Object.entries(regions)) {
    analysis.Global["By Region"][regionName] = {};
    for (const country of countries) {
      analysis.Global["By Region"][regionName][country] = {};
    }
  }

  return analysis;
}

// Generate both datasets
seed = 42;
const valueData = generateData(false);
seed = 7777;
const volumeData = generateData(true);
const segmentationAnalysis = buildSegmentationAnalysis();

// Write files
const outDir = path.join(__dirname, 'public', 'data');
fs.writeFileSync(path.join(outDir, 'value.json'), JSON.stringify(valueData, null, 2));
fs.writeFileSync(path.join(outDir, 'volume.json'), JSON.stringify(volumeData, null, 2));
fs.writeFileSync(path.join(outDir, 'segmentation_analysis.json'), JSON.stringify(segmentationAnalysis, null, 2));

console.log('Generated value.json, volume.json, and segmentation_analysis.json successfully');
console.log('Value geographies:', Object.keys(valueData).length);
console.log('Volume geographies:', Object.keys(volumeData).length);
console.log('Segment types:', Object.keys(valueData['North America']).filter(k => k !== 'By Country'));
console.log('Sample - North America, By Source Oil Type:', JSON.stringify(valueData['North America']['By Source Oil Type'], null, 2));
