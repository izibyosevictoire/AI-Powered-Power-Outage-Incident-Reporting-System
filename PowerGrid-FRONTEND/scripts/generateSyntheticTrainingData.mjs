import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const locationsPath = path.join(projectRoot, "src", "data", "rwandaLocations.json");
const outputDir = path.join(projectRoot, "data", "ml");
const outputCsvPath = path.join(outputDir, "synthetic_reg_powergrid_training.csv");
const outputMetaPath = path.join(outputDir, "synthetic_reg_powergrid_training.meta.json");

const INCIDENT_TYPES = ["Power Outage", "Line Fault", "Transformer Issue", "Voltage Fluctuation", "Low Voltage", "Planned Maintenance"];
const WEATHER = ["Sunny", "Rain", "Storm", "Windy", "Cloudy"];
const REASONS = [
  "Maintenance and extension works on feeder line",
  "Emergency response on damaged distribution line",
  "Transformer overload and protection trip",
  "Vegetation interference on medium-voltage line",
  "Scheduled preventive maintenance",
  "Unplanned equipment failure",
];
const TEAM_NAMES = ["Team Alpha", "Team Bravo", "Team Delta", "Team Kivu", "Team Kigali", "Team Rubavu"];

function seededRng(seed = 20260520) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const rand = seededRng();

function pick(values) {
  return values[Math.floor(rand() * values.length)];
}

function randInt(min, max) {
  return Math.floor(rand() * (max - min + 1)) + min;
}

function toIso(date) {
  return date.toISOString();
}

function csvEscape(value) {
  const text = value == null ? "" : String(value);
  if (text.includes(",") || text.includes('"') || text.includes("\n")) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

function formatRegDate(date) {
  const day = date.getUTCDate();
  const month = date.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
  const year = date.getUTCFullYear();
  const suffix = day === 1 || day === 21 || day === 31 ? "st" : day === 2 || day === 22 ? "nd" : day === 3 || day === 23 ? "rd" : "th";
  return `${day}${suffix}${month} ${year}`;
}

function formatRegWindow(start, end) {
  function to12h(date) {
    let h = date.getUTCHours();
    const m = date.getUTCMinutes();
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${pad2(h)}:${pad2(m)}${ampm}`;
  }
  return `${to12h(start)} - ${to12h(end)}`;
}

function derivePriority(affectedCustomers, incidentType, weather) {
  if (incidentType === "Transformer Issue" || weather === "Storm" || affectedCustomers >= 450) return "Critical";
  if (incidentType === "Power Outage" || affectedCustomers >= 220) return "High";
  if (affectedCustomers >= 80) return "Medium";
  return "Low";
}

function slaTargetMinutes(priority) {
  if (priority === "Critical") return 120;
  if (priority === "High") return 240;
  if (priority === "Medium") return 360;
  return 480;
}

function buildAreaHierarchy(locations) {
  const rows = [];
  for (const province of Object.keys(locations)) {
    const districts = locations[province];
    for (const district of Object.keys(districts)) {
      const sectors = districts[district];
      for (const sector of Object.keys(sectors)) {
        const cells = sectors[sector];
        for (const cell of Object.keys(cells)) {
          const villages = cells[cell];
          for (const village of villages) {
            rows.push({ province, district, sector, cell, village });
          }
        }
      }
    }
  }
  return rows;
}

function buildRow(index, area) {
  const incidentType = pick(INCIDENT_TYPES);
  const weather = pick(WEATHER);
  const reason = pick(REASONS);
  const team = pick(TEAM_NAMES);
  const teamExperienceYears = randInt(1, 12);
  const month = randInt(0, 11);
  const day = randInt(1, 28);
  const hour = randInt(0, 23);
  const minute = randInt(0, 59);
  const reportedAt = new Date(Date.UTC(2024 + randInt(0, 2), month, day, hour, minute));
  const occurredAt = new Date(reportedAt.getTime() - randInt(5, 95) * 60 * 1000);
  const affectedCustomers = incidentType === "Planned Maintenance" ? randInt(20, 300) : randInt(5, 650);
  const priority = derivePriority(affectedCustomers, incidentType, weather);
  const slaMinutes = slaTargetMinutes(priority);
  const isWeekend = [0, 6].includes(reportedAt.getUTCDay()) ? 1 : 0;
  const isPeakHour = reportedAt.getUTCHours() >= 17 && reportedAt.getUTCHours() <= 22 ? 1 : 0;
  const attachmentCount = randInt(0, 5);
  const communicationCount = randInt(1, 6);

  const assignMinutes = randInt(5, priority === "Critical" ? 45 : 120);
  const dispatchMinutes = randInt(5, priority === "Critical" ? 35 : 90);
  let restoreMinutes =
    randInt(50, 700) +
    (priority === "Critical" ? 120 : 0) +
    (weather === "Storm" ? 90 : weather === "Rain" ? 35 : 0) +
    (incidentType === "Transformer Issue" ? 80 : 0);

  if (incidentType === "Planned Maintenance") {
    restoreMinutes = randInt(90, 260);
  }

  const totalResolutionMinutes = assignMinutes + dispatchMinutes + restoreMinutes;
  const resolvedAt = new Date(reportedAt.getTime() + totalResolutionMinutes * 60 * 1000);
  const slaBreached = totalResolutionMinutes > slaMinutes ? 1 : 0;
  const escalated = priority === "Critical" || (priority === "High" && totalResolutionMinutes > slaMinutes) ? 1 : 0;
  const incidentStatus = resolvedAt.getTime() < Date.now() - 5 * 24 * 60 * 60 * 1000 ? "Past" : "Current";

  const regDate = formatRegDate(reportedAt);
  const regWindow = formatRegWindow(reportedAt, new Date(reportedAt.getTime() + randInt(60, 240) * 60 * 1000));

  return {
    incident_id: `SYN-INC-${String(index).padStart(6, "0")}`,
    reg_date: regDate,
    reg_time_window: regWindow,
    reg_status: incidentStatus,
    reg_reason: reason,
    province: area.province,
    district: area.district,
    sector: area.sector,
    cell: area.cell,
    village: area.village,
    location_label: `${area.village}, ${area.cell}, ${area.sector}, ${area.district}, ${area.province}`,
    incident_type: incidentType,
    weather_condition: weather,
    reported_at_utc: toIso(reportedAt),
    occurred_at_utc: toIso(occurredAt),
    resolved_at_utc: toIso(resolvedAt),
    assigned_team: team,
    team_experience_years: teamExperienceYears,
    affected_customers: affectedCustomers,
    priority,
    time_to_assign_minutes: assignMinutes,
    time_to_dispatch_minutes: dispatchMinutes,
    restoration_minutes: restoreMinutes,
    total_resolution_minutes: totalResolutionMinutes,
    sla_target_minutes: slaMinutes,
    sla_breached_label: slaBreached,
    escalation_label: escalated,
    is_weekend: isWeekend,
    is_peak_hour: isPeakHour,
    attachment_count: attachmentCount,
    communication_updates_count: communicationCount,
    eta_prediction_target_minutes: totalResolutionMinutes,
  };
}

function main() {
  const rawLocations = JSON.parse(fs.readFileSync(locationsPath, "utf8"));
  const areas = buildAreaHierarchy(rawLocations);
  const rowsToGenerate = 4500;
  const rows = [];

  for (let i = 1; i <= rowsToGenerate; i++) {
    rows.push(buildRow(i, pick(areas)));
  }

  const headers = Object.keys(rows[0]);
  const csvLines = [headers.join(",")];
  for (const row of rows) {
    csvLines.push(headers.map((key) => csvEscape(row[key])).join(","));
  }

  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(outputCsvPath, csvLines.join("\n"), "utf8");

  const metadata = {
    generatedAtUtc: new Date().toISOString(),
    rows: rows.length,
    columns: headers,
    seed: 20260520,
    notes: [
      "Synthetic dataset for model prototyping only (not real REG customer data).",
      "Targets included: eta_prediction_target_minutes, sla_breached_label, escalation_label.",
      "Location hierarchy sampled from Rwanda location dataset in this repo.",
    ],
  };
  fs.writeFileSync(outputMetaPath, JSON.stringify(metadata, null, 2), "utf8");

  console.log(`Generated ${rows.length} rows`);
  console.log(`CSV: ${outputCsvPath}`);
  console.log(`Metadata: ${outputMetaPath}`);
}

main();
