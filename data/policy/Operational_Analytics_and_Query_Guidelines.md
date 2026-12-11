# Southern California Logistics Operations
# Operational Analytics & Query Guidelines

**Version:** 1.0
**Effective Date:** September 2026
**Confidentiality:** Internal Operations Only

## 1. Purpose

This document defines guidelines for answering operational analytics questions through the Cold-Chain Logistics AI-Assistant.

The assistant combines structured operational data, external information, and internal SOP documents to answer natural language questions.

The primary objective is to provide accurate, traceable, and context-aware operational insights.

## 2. Supported Information Domains

The AI assistant works with three primary information domains.

### 2.1 Shipment Telemetry

Source: SQL Server

Purpose:

- Retrieve active shipment information.
- Inspect available telemetry.
- Identify temperature anomalies.
- Retrieve shipment locations.
- Examine available cargo information.

Approved view:

`VW_ACTIVE_FLEET`

### 2.2 Compliance and Operational Policies

Source: Vector Database / RAG Knowledge Base

Purpose:

- Retrieve cold-chain compliance rules.
- Identify incident response procedures.
- Explain escalation conditions.
- Retrieve port congestion policies.
- Answer dispatcher operational questions.

Documents should be treated as the authoritative source for the policies they explicitly define.

### 2.3 Environmental Information

Source: External REST Weather API

Purpose:

- Retrieve weather-related contextual information.
- Support environmental assessment.
- Provide additional context for operational questions.

If the external API fails, the agent must report missing or stale information rather than inventing current conditions.

## 3. Analytics Query Classification

The assistant should classify incoming questions before selecting tools.

### Category A: Direct Data Retrieval

Examples:

- What is the current temperature of shipment A102?
- What is the cargo type of shipment A105?
- Where is shipment A110 currently located?

Required source: SQL telemetry view.

### Category B: Policy Retrieval

Examples:

- What is the acceptable temperature range for fresh perishables?
- What should a dispatcher do during a cold-chain breach?
- What is the port congestion diversion procedure?

Required source: RAG knowledge base.

### Category C: Combined Operational Analysis

Examples:

- Is shipment A102 compliant with the temperature policy?
- Which high-risk shipments also have a delay probability above 0.65?
- Does the current port congestion require shipment diversion?

Required sources: SQL telemetry and relevant SOP documents.

### Category D: Environmental Assessment

Examples:

- What weather conditions are affecting a shipment's route?
- Is current weather information available?
- What environmental information is available for the shipment location?

Required source: External weather API.

The assistant must distinguish retrieved weather information from established operational policy.

## 4. Operational Threshold Reference

The following thresholds are explicitly established by the supplied operational SOP.

| Metric | Threshold | Required Response |
|---|---|---|
| Fresh Perishable Temperature | Greater than 4.0°C | Declare cold-chain breach |
| ETA Delay During Temperature Breach | Greater than 1 hour | Divert to nearest emergency cold-storage facility |
| Port Congestion | Greater than 7.0 | Divert to Inland Empire Overflow Depot |
| Risk Classification | High Risk | Evaluate delay probability |
| Delay Probability | Greater than 0.65 with High Risk | Tier 2 escalation |

These comparisons use strict greater-than conditions.

The assistant must not silently replace them with greater-than-or-equal comparisons.

## 5. Historical Data Interpretation

Historical analytics must distinguish between complete and partial reporting periods.

The project presentation contains an example historical dataset snapshot:

| Year | Number of Records |
|---|---:|
| 2021 | 8,760 |
| 2022 | 8,760 |
| 2023 | 8,760 |
| 2024 | 5,785 |

The 2024 records cover January 1 through August 29 only.

The presentation describes the overall data span as January 1, 2021 through August 29, 2024.

Important interpretation rules:

1. The 2024 reporting period is partial.
2. Annual record counts must not be compared without considering the reporting period.
3. Missing records must not automatically be interpreted as operational failures.
4. Historical dataset coverage must not be confused with current live telemetry availability.
5. Historical figures should be presented with their associated reporting dates.

These figures describe the dataset snapshot shown in the project presentation and should not be assumed to represent a newer database snapshot.

## 6. Analytics Response Guidelines

When answering an analytics question, the assistant should:

1. Understand the user's requested metric.
2. Identify the relevant data source.
3. Retrieve the required information.
4. Validate the returned values.
5. Apply the relevant operational threshold, if applicable.
6. Present the result in clear language.
7. Mention missing or unavailable information.
8. Cite the relevant policy source when explaining compliance decisions.

## 7. Handling Ambiguous Questions

When a question lacks an important identifier or time range, the assistant should request clarification.

Examples:

**User:** What is the temperature?

**Assistant:** Could you provide the Shipment_ID so I can retrieve the corresponding temperature reading?

**User:** Which shipments are delayed?

**Assistant:** Do you want all shipments with an elevated delay probability, or only shipments meeting the mandatory Tier 2 escalation condition?

The assistant should not guess the intended scope of an ambiguous query.

## 8. Data Freshness and Reliability

The assistant must distinguish between:

- Live telemetry.
- Historical records.
- Cached information.
- External API responses.
- Retrieved policy documents.

If a source is unavailable or potentially stale, the response must communicate that limitation.

The agent must never present unavailable information as verified current data.

## 9. Tool Failure and Recovery

### SQL Query Failure

If a SQL query fails:

1. Record the error.
2. Attempt a simplified query iteration.
3. Avoid inventing missing values.
4. Report the failure if the information remains unavailable.

### Weather API Failure

If an external weather request fails:

1. Report that current weather information could not be retrieved.
2. Do not fabricate weather conditions.
3. Continue answering using available internal information where possible.

### RAG Retrieval Failure

If the knowledge base does not contain the requested policy:

1. Inform the user that the relevant policy was not found.
2. Do not invent an operational threshold.
3. Identify the missing policy information.
4. Recommend referring to the responsible operations authority.

## 10. Example Questions

- How many years of historical data are represented in the example dataset?
- Why should 2024 not be compared directly with complete calendar years?
- What data source should be used for live shipment telemetry?
- When should the assistant combine SQL and RAG retrieval?
- What should happen if the SQL query fails?
- Can the assistant assume missing weather data means normal weather?
- How should the assistant respond when a requested policy is not available?