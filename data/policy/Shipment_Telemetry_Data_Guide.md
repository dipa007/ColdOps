# Southern California Logistics Operations
# Shipment Telemetry & Data Interpretation Guide

**Version:** 1.1
**Effective Date:** September 2026
**Confidentiality:** Internal Operations Only

## 1. Purpose

This document defines the shipment telemetry fields and their interpretation within the Cold-Chain Logistics AI-Assistant.

The assistant uses structured shipment telemetry to answer operational questions, identify anomalies, evaluate shipment risks, and support logistics decisions.

## 2. Shipment Telemetry Field Mapping

The following mapping defines the relationship between legacy field names and actual database column names.

| Legacy Field Name | Database Column | Description |
|---|---|---|
| timestamp | TS_UTC | Timestamp of the telemetry record in UTC |
| vehicle_gps_latitude | V_LAT | Vehicle's geographic latitude |
| vehicle_gps_longitude | V_LON | Vehicle's geographic longitude |
| iot_temperature | IOT_TEMP_VAL_C | IoT-reported cargo compartment temperature in Celsius |
| cargo_condition_status | CGO_COND_CD | Cargo condition status code |
| risk_classification | RISK_CLS_TXT | Shipment risk classification |
| delay_probability | DELAY_PROB_DEC | Predicted probability of shipment delay |
| port_congestion_level | PRT_CNG_LVL | Port congestion severity index |
| route_risk_level | RT_RSK_IDX | Route risk index |

## 3. Field Interpretation

### 3.1 Timestamp

**Database Column:** `TS_UTC`

Represents the UTC timestamp associated with a telemetry record.

All time-based analysis should account for the UTC timezone.

### 3.2 Vehicle GPS Coordinates

**Latitude:** `V_LAT`

**Longitude:** `V_LON`

These fields represent the geographical position of a vehicle.

They can be used to:

- Identify the approximate vehicle location.
- Monitor vehicle movement.
- Support route-related operational queries.
- Associate environmental information with shipment locations.

Both coordinates should be considered together when interpreting vehicle location.

### 3.3 IoT Temperature

**Database Column:** `IOT_TEMP_VAL_C`

Represents the IoT-reported temperature of the refrigerated cargo compartment in degrees Celsius.

For fresh perishables:

- Acceptable temperature range: 0.0°C to 4.0°C.
- Critical breach: Temperature strictly greater than 4.0°C.
- A critical breach requires immediate dispatcher intervention.

### 3.4 Cargo Condition Status

**Database Column:** `CGO_COND_CD`

Represents the cargo condition status code.

This field provides information about the recorded condition of the cargo.

The exact code-to-description mapping must be obtained from the approved operational data dictionary.

The assistant must not invent interpretations for unknown cargo condition codes.

### 3.5 Risk Classification

**Database Column:** `RISK_CLS_TXT`

Represents the risk classification assigned to a shipment.

One explicitly documented classification is:

- High Risk

High-risk shipments require additional attention when combined with elevated delay probability.

### 3.6 Delay Probability

**Database Column:** `DELAY_PROB_DEC`

Represents the predicted probability of shipment delay.

The documented escalation threshold is:

- Greater than 0.65: Qualifies for Tier 2 escalation when the shipment is also classified as High Risk.

A delay probability alone does not satisfy the documented combined escalation condition.

### 3.7 Port Congestion Level

**Database Column:** `PRT_CNG_LVL`

Represents the port congestion severity index.

The documented threshold for the Port of Long Beach / LA is:

- Greater than 7.0: Standard routing is suspended.
- Active shipments must be diverted to the Inland Empire Overflow Depot in San Bernardino for cross-docking.

### 3.8 Route Risk Level

**Database Column:** `RT_RSK_IDX`

Represents the route risk index associated with a shipment's route.

This field can be used for route risk analysis and operational monitoring.

The supplied SOP does not define specific numerical thresholds or mandatory actions for this field.

The assistant must not independently invent route risk classifications or diversion thresholds.

## 4. Operational Threshold Reference

| Metric | Database Column | Threshold | Required Response |
|---|---|---|---|
| Fresh Perishable Temperature | IOT_TEMP_VAL_C | Greater than 4.0°C | Declare cold-chain breach |
| ETA Delay During Temperature Breach | — | Greater than 1 hour | Divert to emergency cold storage |
| Port Congestion | PRT_CNG_LVL | Greater than 7.0 | Divert to Inland Empire Overflow Depot |
| Risk Classification | RISK_CLS_TXT | High Risk | Evaluate delay probability |
| Delay Probability | DELAY_PROB_DEC | Greater than 0.65 with High Risk | Tier 2 escalation |

All threshold comparisons use strict greater-than conditions where specified.

## 5. Data Interpretation Rules

The AI assistant must follow these rules:

1. Use the actual database column names when constructing structured data queries.
2. Use `TS_UTC` for telemetry timestamps.
3. Interpret `V_LAT` and `V_LON` together when identifying vehicle locations.
4. Do not confuse temperature values with temperature thresholds.
5. Interpret `DELAY_PROB_DEC` as a probability value between 0 and 1 when represented in decimal form.
6. Evaluate `RISK_CLS_TXT` and `DELAY_PROB_DEC` together when checking the documented Tier 2 escalation trigger.
7. Do not assume that missing telemetry values indicate normal operating conditions.
8. Do not fabricate cargo condition descriptions or route risk thresholds.

## 6. Missing or Unavailable Telemetry

When a required telemetry field is unavailable:

- Clearly identify the missing field.
- Do not assume the shipment is compliant.
- Do not generate an estimated value.
- Explain that the operational assessment is incomplete.
- Recommend checking the underlying telemetry source.

## 7. Data Source and Access Restrictions

The agent accesses shipment telemetry through the approved read-only SQL view.

`VW_ACTIVE_FLEET`

The agent must not access unauthorized underlying database tables or perform database modifications.

All structured data retrieval must follow the configured database access restrictions.

## 8. Example Questions

The assistant should be able to answer:

- What telemetry fields are available for shipment analysis?
- What does IOT_TEMP_VAL_C represent?
- What is the acceptable temperature range for fresh perishables?
- What does CGO_COND_CD represent?
- What is the difference between RISK_CLS_TXT and DELAY_PROB_DEC?
- What does RT_RSK_IDX represent?
- Which fields are used to identify vehicle location?
- What happens when port congestion exceeds 7.0?
- What should happen when temperature telemetry is missing?
- Which fields are required to evaluate Tier 2 escalation?