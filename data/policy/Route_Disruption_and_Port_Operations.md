# Southern California Logistics Operations
# Route Disruption & Port Operations Policy

**Version:** 1.0
**Effective Date:** September 2026
**Confidentiality:** Internal Operations Only

## 1. Purpose

This document defines operational procedures for managing route disruptions, port congestion, and shipment diversion requirements.

The objective is to minimize unnecessary freight holding time and maintain shipment continuity during transportation disruptions.

## 2. Port Congestion Monitoring

Port congestion is monitored using the operational variable:

`PRT_CNG_LVL`

The congestion severity index is used to determine whether standard routing remains operationally acceptable.

The documented congestion trigger applies to:

- Port of Long Beach
- Port of Los Angeles

## 3. Congestion Severity Trigger

### Critical Congestion Condition

**Condition:**

`PRT_CNG_LVL > 7.0`

When the congestion severity index exceeds 7.0:

1. Standard routing is suspended.
2. Active shipments must not be held at the port.
3. Shipments must be diverted to the designated overflow depot.
4. Cross-docking operations must be coordinated at the destination facility.

A congestion value of exactly 7.0 does not satisfy the documented greater-than threshold.

## 4. Designated Overflow Facility

**Facility:** Inland Empire Overflow Depot

**Location:** San Bernardino, California

**Operational Purpose:**

The facility serves as the designated overflow destination during critical congestion at the Port of Long Beach / LA.

Its documented operational role is to support cross-docking operations.

When the congestion trigger is satisfied, the assistant should identify this facility as the designated diversion destination.

## 5. Cross-Docking Operations

Cross-docking is used to transfer freight between transportation vehicles or distribution channels without treating the port as a holding location.

During a congestion-triggered diversion:

- Active shipments are redirected to the designated overflow depot.
- Freight is processed through cross-docking operations.
- The dispatcher coordinates the diversion.
- Shipment continuity is prioritized over waiting at the congested port.

The available SOP does not specify individual loading schedules, dock assignments, or cross-docking capacity limits.

The assistant must not invent these operational details.

## 6. Route Disruption Assessment

When a dispatcher reports a potential route disruption, the assistant should:

1. Identify the affected shipment.
2. Retrieve available shipment information.
3. Determine whether the disruption involves port congestion.
4. Retrieve the applicable congestion index when available.
5. Compare the index against the documented threshold.
6. Identify the required operational response.
7. Communicate any missing information.

## 7. Weather-Related Route Disruptions

Weather information is an external data source used by the AI assistant for operational context.

The technical design includes integration with an external REST Weather API.

However, the supplied operational SOP does not establish:

- Specific weather severity thresholds.
- Mandatory weather-based diversion rules.
- Weather-related speed restrictions.
- Specific weather closure procedures.
- Alternative weather-based routes.

Therefore, weather information must be treated as contextual evidence unless an applicable approved SOP provides an explicit operational instruction.

The assistant must not independently invent weather-based routing policies.

## 8. External Data Availability

If the weather API becomes unavailable:

- The assistant must report that current weather information is unavailable.
- Previously retrieved information must not be presented as current.
- The assistant must not fabricate weather conditions.
- The assistant may continue answering questions using available internal shipment and SOP information.

## 9. Operational Responsibilities

### Dispatcher

- Monitor route and congestion conditions.
- Coordinate shipment diversion.
- Ensure active shipments follow the applicable SOP.
- Document operational mitigation.

### Logistics Manager

- Handle escalated operational incidents.
- Support decisions requiring management intervention.
- Coordinate exceptional operational situations.

## 10. Example Questions

- What happens when port congestion exceeds 7.0?
- Where should shipments be diverted during critical port congestion?
- Can freight remain at the port during a congestion-triggered diversion?
- What is the purpose of the Inland Empire Overflow Depot?
- What is cross-docking?
- Does the SOP define a weather-based diversion threshold?
- What happens when the external weather API is unavailable?