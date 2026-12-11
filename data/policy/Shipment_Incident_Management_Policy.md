# Southern California Logistics Operations
# Shipment Incident Management Policy

**Version:** 1.0
**Effective Date:** September 2026
**Confidentiality:** Internal Operations Only

## 1. Purpose

This policy establishes the incident management framework for identifying, evaluating, and responding to operational disruptions affecting active logistics shipments.

The primary objectives are:

- Minimize cargo spoilage.
- Maintain cold-chain compliance.
- Reduce shipment delays.
- Ensure timely escalation of high-risk incidents.
- Maintain clear operational accountability.

## 2. Incident Categories

Operational incidents are classified into the following categories:

### 2.1 Cold-Chain Temperature Incident

A cold-chain incident occurs when the IoT temperature exceeds the permitted threshold for fresh perishable cargo.

**Trigger:**

`IOT_TEMP_VAL_C > 4.0°C`

**Required Actions:**

1. The dispatcher must immediately contact the driver.
2. The driver must restart the auxiliary cooling unit.
3. The dispatcher must monitor the shipment's operational condition.
4. If ETA delay exceeds one hour, the vehicle must be diverted to the nearest emergency cold-storage facility.

The dispatcher must not ignore a critical temperature breach even if the shipment is otherwise on schedule.

### 2.2 Shipment Delay Incident

A shipment delay incident occurs when a shipment is predicted to experience a delivery delay.

The agent should evaluate:

- Shipment risk classification.
- Delay probability.
- Available shipment telemetry.
- Relevant operational SOPs.

A delay probability greater than 0.65 becomes a Tier 2 escalation trigger only when combined with a High Risk classification.

### 2.3 Port Congestion Incident

Port congestion incidents are evaluated using the port congestion severity index.

**Trigger:**

`PRT_CNG_LVL > 7.0`

Applicable locations:

- Port of Long Beach
- Port of Los Angeles

**Required Actions:**

1. Suspend standard routing.
2. Do not hold freight at the port.
3. Divert all active shipments to the Inland Empire Overflow Depot.
4. The designated depot is located in San Bernardino.
5. Coordinate cross-docking operations.

## 3. Incident Severity and Escalation

### Tier 1: Dispatcher-Level Response

Tier 1 incidents are handled directly by the dispatcher.

Examples include:

- A temperature reading exceeding the acceptable range.
- Contacting a driver to restart the auxiliary cooling unit.
- Monitoring a shipment experiencing a manageable delay.
- Coordinating operational mitigation within existing SOP authority.

The dispatcher is responsible for documenting the mitigation performed.

### Tier 2: Logistics Manager Escalation

The following combined condition requires mandatory Tier 2 escalation:

| Condition | Required Value |
|---|---|
| Risk Classification | High Risk |
| Delay Probability | Greater than 0.65 |

Both conditions must be satisfied.

The Tier 2 Logistics Manager must be notified when this combination occurs.

The agent must not treat either condition independently as satisfying this particular mandatory escalation rule.

## 4. Additional Escalation Considerations

A critical cold-chain breach combined with an ETA delay greater than one hour requires diversion to emergency cold storage.

The dispatcher should flag this situation to the Tier 2 manager as well.

This operational consideration is separate from the documented High Risk plus delay probability escalation condition.

## 5. Incident Documentation

Every operational incident should have sufficient information to support investigation and accountability.

Where available, incident documentation should include:

- Shipment_ID
- Incident category
- Observed telemetry value
- Applicable threshold
- Detection timestamp
- Mitigation performed
- Current shipment condition
- Escalation status
- Responsible operational personnel

The AI assistant must distinguish between actions recommended and actions actually completed.

## 6. Incident Closure

An incident should not be described as resolved merely because a mitigation has been recommended.

The assistant should distinguish between:

- Incident detected.
- Mitigation recommended.
- Mitigation initiated.
- Mitigation confirmed.
- Incident resolved.

Resolution must be supported by available operational evidence.

## 7. AI Assistant Responsibilities

The assistant is responsible for:

1. Identifying the relevant incident category.
2. Retrieving the applicable SOP.
3. Evaluating available shipment information.
4. Identifying the appropriate operational response.
5. Highlighting mandatory escalation conditions.
6. Presenting the result in understandable language.

The assistant must not claim that it has contacted a driver, diverted a vehicle, or notified a manager unless an authorized tool confirms that the action was completed.

## 8. Example Questions

- What should a dispatcher do during a cold-chain incident?
- When should a shipment be diverted to emergency cold storage?
- What is the difference between Tier 1 and Tier 2 incidents?
- Does a delay probability of 0.72 automatically require Tier 2 escalation?
- What information should be recorded during an incident?
- Can an incident be marked resolved immediately after recommending mitigation?